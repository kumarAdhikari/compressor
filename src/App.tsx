import { useCallback, useRef, useState } from 'react'
import { DropZone } from './components/DropZone'
import { ResultPanel, type ResultState } from './components/ResultPanel'
import { compressImageToTarget } from './lib/compressImage'

const ALLOWED = new Set(['image/png', 'image/jpeg', 'application/pdf'])

function detectMime(file: File): string | null {
  if (file.type && ALLOWED.has(file.type)) return file.type
  const n = file.name.toLowerCase()
  if (n.endsWith('.png')) return 'image/png'
  if (n.endsWith('.jpg') || n.endsWith('.jpeg')) return 'image/jpeg'
  if (n.endsWith('.pdf')) return 'application/pdf'
  return null
}

function extensionForMime(mime: string, fallback: string): string {
  if (mime === 'application/pdf') return '.pdf'
  if (mime === 'image/jpeg') return '.jpg'
  if (mime === 'image/png') return '.png'
  const dot = fallback.lastIndexOf('.')
  return dot >= 0 ? fallback.slice(dot) : ''
}

function outputBasename(inputName: string, mime: string): string {
  const base = inputName.replace(/\.[^/.]+$/, '') || 'compressed'
  return `${base}-compressed${extensionForMime(mime, inputName)}`
}

export default function App() {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ResultState | null>(null)
  const objectUrlRef = useRef<string | null>(null)

  const revokeUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
  }, [])

  const clear = useCallback(() => {
    revokeUrl()
    setResult(null)
  }, [revokeUrl])

  const handleFile = useCallback(
    async (file: File) => {
      const mime = detectMime(file)
      if (!mime) {
        setResult({
          kind: 'error',
          fileName: file.name,
          message:
            'Please choose a PNG, JPEG, or PDF file. Other types are not supported.',
        })
        return
      }

      revokeUrl()
      setBusy(true)
      setResult({
        kind: 'processing',
        fileName: file.name,
        originalBytes: file.size,
        message: 'Starting…',
      })

      try {
        const onProgress = (message: string) => {
          setResult({
            kind: 'processing',
            fileName: file.name,
            originalBytes: file.size,
            message,
          })
        }

        const compressed =
          mime === 'application/pdf'
            ? await (
                await import('./lib/compressPdf')
              ).compressPdfToTarget(file, onProgress)
            : await compressImageToTarget(file, onProgress)

        const url = URL.createObjectURL(compressed.blob)
        objectUrlRef.current = url

        setResult({
          kind: 'success',
          fileName: file.name,
          originalBytes: compressed.originalBytes,
          outputBytes: compressed.outputBytes,
          underCap: compressed.underCap,
          outputMime: compressed.mime,
          downloadUrl: url,
          downloadName: outputBasename(file.name, compressed.mime),
        })
      } catch (e) {
        const message =
          e instanceof Error ? e.message : 'Something went wrong. Try again.'
        setResult({
          kind: 'error',
          fileName: file.name,
          message,
        })
      } finally {
        setBusy(false)
      }
    },
    [revokeUrl],
  )

  const onDownloadClick = useCallback(() => {
    // Optional: analytics hook
  }, [])

  return (
    <div className="min-h-svh bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-12 text-slate-200">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-violet-400/90">
          Local & private
        </p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Compress to 200 KB
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-slate-400">
          Images and PDFs are processed entirely in your browser. Nothing is
          uploaded to a server.
        </p>
      </div>

      <div className="mx-auto mt-10 max-w-3xl">
        <DropZone disabled={busy} onFile={handleFile} />
        <ResultPanel
          result={result}
          onClear={clear}
          onDownload={onDownloadClick}
        />
      </div>
    </div>
  )
}
