/** JPEG encode from canvas; rejects if the browser returns null. */
export function canvasToJpegBlob(
  canvas: HTMLCanvasElement,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Could not encode image as JPEG.'))
      },
      'image/jpeg',
      quality,
    )
  })
}
