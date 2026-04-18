import { formatBytes, TARGET_BYTES } from '../lib/bytes'

export type ResultState =
  | {
      kind: 'processing'
      fileName: string
      originalBytes: number
      message: string
    }
  | {
      kind: 'success'
      fileName: string
      originalBytes: number
      outputBytes: number
      underCap: boolean
      outputMime: string
      downloadUrl: string
      downloadName: string
    }
  | {
      kind: 'error'
      fileName: string
      message: string
    }

type ResultPanelProps = {
  result: ResultState | null
  onClear: () => void
  onDownload: () => void
}

function typeLabel(mime: string): string {
  if (mime === 'application/pdf') return 'PDF'
  if (mime === 'image/jpeg') return 'JPEG'
  if (mime === 'image/png') return 'PNG'
  return 'File'
}

export function ResultPanel({ result, onClear, onDownload }: ResultPanelProps) {
  if (!result) return null

  if (result.kind === 'processing') {
    return (
      <div
        className="mx-auto mt-8 w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900/60 p-6 text-left shadow-lg"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-start gap-4">
          <span
            className="inline-block h-10 w-10 shrink-0 animate-spin rounded-full border-2 border-slate-600 border-t-violet-400"
            aria-hidden
          />
          <div>
            <p className="font-medium text-slate-100">{result.fileName}</p>
            <p className="mt-1 text-sm text-slate-400">
              Original size {formatBytes(result.originalBytes)}
            </p>
            <p className="mt-2 text-sm text-violet-200/90">{result.message}</p>
          </div>
        </div>
      </div>
    )
  }

  if (result.kind === 'error') {
    return (
      <div
        className="mx-auto mt-8 w-full max-w-xl rounded-2xl border border-red-900/50 bg-red-950/30 p-6 text-left"
        role="alert"
      >
        <p className="font-medium text-red-200">{result.fileName}</p>
        <p className="mt-2 text-sm text-red-100/90">{result.message}</p>
        <button
          type="button"
          onClick={onClear}
          className="mt-4 rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
        >
          Try another file
        </button>
      </div>
    )
  }

  const savings =
    result.originalBytes > 0
      ? Math.round((1 - result.outputBytes / result.originalBytes) * 100)
      : 0

  return (
    <div className="mx-auto mt-8 w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900/60 p-6 text-left shadow-lg">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold text-slate-100">{result.fileName}</h2>
        <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300">
          {typeLabel(result.outputMime)}
        </span>
      </div>

      <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-lg bg-slate-800/50 px-3 py-2">
          <dt className="text-slate-500">Before</dt>
          <dd className="font-mono text-slate-200">
            {formatBytes(result.originalBytes)}
          </dd>
        </div>
        <div className="rounded-lg bg-slate-800/50 px-3 py-2">
          <dt className="text-slate-500">After</dt>
          <dd className="font-mono text-slate-200">
            {formatBytes(result.outputBytes)}
            {savings > 0 && (
              <span className="ml-2 text-emerald-400/90">−{savings}%</span>
            )}
          </dd>
        </div>
      </dl>

      {!result.underCap && (
        <p className="mt-4 rounded-lg border border-amber-900/40 bg-amber-950/25 px-3 py-2 text-sm text-amber-100/90">
          This file could not reach under {formatBytes(TARGET_BYTES)} without
          extreme quality loss. The download is the smallest version we could
          produce.
        </p>
      )}

      {result.underCap && (
        <p className="mt-4 text-sm text-emerald-400/90">
          Output is under {formatBytes(TARGET_BYTES)}.
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={result.downloadUrl}
          download={result.downloadName}
          onClick={onDownload}
          className="inline-flex items-center justify-center rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-400 focus:ring-offset-2 focus:ring-offset-slate-950"
        >
          Download
        </a>
        <button
          type="button"
          onClick={onClear}
          className="rounded-xl border border-slate-600 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
        >
          Clear
        </button>
      </div>
    </div>
  )
}
