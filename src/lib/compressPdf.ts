import { PDFDocument } from 'pdf-lib'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import type { PDFPageProxy } from 'pdfjs-dist'
import { TARGET_BYTES } from './bytes'
import { canvasToJpegBlob } from './canvasBlob'
import type { CompressProgress } from './compressImage'

import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

if (typeof GlobalWorkerOptions !== 'undefined') {
  GlobalWorkerOptions.workerSrc = workerSrc
}

export type PdfCompressResult = {
  blob: Blob
  mime: string
  underCap: boolean
  originalBytes: number
  outputBytes: number
}

async function renderPageToCanvas(
  page: PDFPageProxy,
  scale: number,
): Promise<HTMLCanvasElement> {
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  const w = Math.ceil(viewport.width)
  const h = Math.ceil(viewport.height)
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas is not available in this browser.')

  const task = page.render({
    canvasContext: ctx,
    viewport,
    canvas,
  })
  await task.promise
  return canvas
}

async function buildRasterPdf(
  canvases: HTMLCanvasElement[],
  quality: number,
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create()

  for (const canvas of canvases) {
    const jpegBytes = await canvasToJpegBlob(canvas, quality)
    const raw = new Uint8Array(await jpegBytes.arrayBuffer())
    const image = await pdfDoc.embedJpg(raw)
    const { width, height } = image.scale(1)
    const page = pdfDoc.addPage([width, height])
    page.drawImage(image, {
      x: 0,
      y: 0,
      width,
      height,
    })
  }

  return pdfDoc.save({ useObjectStreams: false })
}

/** Binary search quality for fixed raster canvases. */
async function smallestPdfUnderQualitySearch(
  canvases: HTMLCanvasElement[],
): Promise<{ bytes: Uint8Array; underCap: boolean }> {
  let low = 0.05
  let high = 0.92
  let bestBytes: Uint8Array | null = null
  let bestSize = Infinity

  for (let i = 0; i < 14; i++) {
    const mid = (low + high) / 2
    const bytes = await buildRasterPdf(canvases, mid)
    const size = bytes.byteLength
    if (size < bestSize) {
      bestSize = size
      bestBytes = bytes
    }
    if (size <= TARGET_BYTES) {
      low = mid
    } else {
      high = mid
    }
  }

  const bytes = await buildRasterPdf(canvases, low)
  const underCap = bytes.byteLength <= TARGET_BYTES
  if (bytes.byteLength < bestSize) {
    return { bytes, underCap }
  }
  return {
    bytes: bestBytes!,
    underCap: bestBytes!.byteLength <= TARGET_BYTES,
  }
}

export async function compressPdfToTarget(
  file: File,
  onProgress?: CompressProgress,
): Promise<PdfCompressResult> {
  const originalBytes = file.size

  if (file.size <= TARGET_BYTES) {
    onProgress?.('File is already under 200 KB.')
    return {
      blob: file,
      mime: 'application/pdf',
      underCap: true,
      originalBytes,
      outputBytes: file.size,
    }
  }

  const data = new Uint8Array(await file.arrayBuffer())

  onProgress?.('Loading PDF…')
  const loadingTask = getDocument({ data, useSystemFonts: true })
  const pdf = await loadingTask.promise

  try {
    const numPages = pdf.numPages
    if (numPages < 1) {
      throw new Error('This PDF has no pages.')
    }

    let baseMaxDim = 0
    for (let p = 1; p <= numPages; p++) {
      const page = await pdf.getPage(p)
      const vp = page.getViewport({ scale: 1 })
      baseMaxDim = Math.max(baseMaxDim, vp.width, vp.height)
    }

    /** Scale relative to default viewport so wide/tall pages shrink first. */
    let layoutScale = Math.min(1.6, 1400 / Math.max(baseMaxDim, 1))
    const minLayout = 0.35
    let best: { bytes: Uint8Array; underCap: boolean } | null = null

    while (layoutScale >= minLayout - 1e-6) {
      onProgress?.(`Rendering ${numPages} page${numPages > 1 ? 's' : ''}…`)

      const canvases: HTMLCanvasElement[] = []
      for (let p = 1; p <= numPages; p++) {
        const page = await pdf.getPage(p)
        const canvas = await renderPageToCanvas(page, layoutScale)
        canvases.push(canvas)
      }

      onProgress?.('Tuning JPEG quality for size…')
      const { bytes, underCap } =
        await smallestPdfUnderQualitySearch(canvases)

      if (!best || bytes.byteLength < best.bytes.byteLength) {
        best = { bytes, underCap }
      }

      if (underCap) {
        const blob = new Blob([new Uint8Array(bytes)], {
          type: 'application/pdf',
        })
        return {
          blob,
          mime: 'application/pdf',
          underCap: true,
          originalBytes,
          outputBytes: blob.size,
        }
      }

      layoutScale *= 0.78
    }

    if (!best) {
      throw new Error('Could not build a compressed PDF.')
    }

    const blob = new Blob([new Uint8Array(best.bytes)], {
      type: 'application/pdf',
    })
    return {
      blob,
      mime: 'application/pdf',
      underCap: best.underCap,
      originalBytes,
      outputBytes: blob.size,
    }
  } finally {
    await pdf.destroy()
  }
}
