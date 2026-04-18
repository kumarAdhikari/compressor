import { TARGET_BYTES } from './bytes'
import { canvasToJpegBlob } from './canvasBlob'

const MAX_CANVAS_EDGE = 8192
const MIN_EDGE = 128

export type CompressProgress = (message: string) => void

export type ImageCompressResult = {
  blob: Blob
  mime: string
  underCap: boolean
  originalBytes: number
  outputBytes: number
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file)
  } catch {
    throw new Error('Could not read this image. The file may be damaged.')
  }
}

function fitDimensions(
  width: number,
  height: number,
  maxEdge: number,
): { width: number; height: number } {
  const scale = Math.min(1, maxEdge / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/** Binary search JPEG quality; prefer under cap, else smallest blob. */
async function bestQualityUnderCap(
  canvas: HTMLCanvasElement,
): Promise<{ blob: Blob; underCap: boolean }> {
  let low = 0.05
  let high = 0.92
  let bestBlob: Blob | null = null
  let bestSize = Infinity

  for (let i = 0; i < 14; i++) {
    const mid = (low + high) / 2
    const blob = await canvasToJpegBlob(canvas, mid)
    if (blob.size < bestSize) {
      bestSize = blob.size
      bestBlob = blob
    }
    if (blob.size <= TARGET_BYTES) low = mid
    else high = mid
  }

  const atLow = await canvasToJpegBlob(canvas, low)
  if (atLow.size < bestSize) {
    bestBlob = atLow
    bestSize = atLow.size
  }

  return {
    blob: bestBlob!,
    underCap: bestBlob!.size <= TARGET_BYTES,
  }
}

export async function compressImageToTarget(
  file: File,
  onProgress?: CompressProgress,
): Promise<ImageCompressResult> {
  const originalBytes = file.size

  if (file.size <= TARGET_BYTES) {
    onProgress?.('File is already under 200 KB.')
    return {
      blob: file,
      mime: file.type || 'application/octet-stream',
      underCap: true,
      originalBytes,
      outputBytes: file.size,
    }
  }

  onProgress?.('Loading image…')
  const bitmap = await loadBitmap(file)

  let maxEdge = Math.min(
    MAX_CANVAS_EDGE,
    Math.max(bitmap.width, bitmap.height),
  )

  let lastBlob: Blob | null = null

  for (let attempt = 0; attempt < 24; attempt++) {
    const { width, height } = fitDimensions(
      bitmap.width,
      bitmap.height,
      maxEdge,
    )
    onProgress?.(`Compressing (${width}×${height})…`)

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas is not available in this browser.')

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(bitmap, 0, 0, width, height)

    const { blob, underCap } = await bestQualityUnderCap(canvas)
    lastBlob = blob

    if (underCap) {
      bitmap.close()
      return {
        blob,
        mime: 'image/jpeg',
        underCap: true,
        originalBytes,
        outputBytes: blob.size,
      }
    }

    if (Math.max(width, height) <= MIN_EDGE) {
      break
    }
    maxEdge = Math.max(
      MIN_EDGE,
      Math.floor(Math.max(width, height) * 0.82),
    )
  }

  bitmap.close()

  if (!lastBlob) {
    throw new Error('Compression failed.')
  }

  return {
    blob: lastBlob,
    mime: 'image/jpeg',
    underCap: lastBlob.size <= TARGET_BYTES,
    originalBytes,
    outputBytes: lastBlob.size,
  }
}
