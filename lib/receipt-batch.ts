export const RECEIPT_CONCURRENCY = 3
export const RECEIPT_AUTO_RETRIES = 2
export const PHOTO_RESIZE_BYTES = Math.round(1.5 * 1024 * 1024)
export const PHOTO_MAX_EDGE = 1600

export function shouldResizePhoto(mime: string, size: number): boolean {
  return (mime === "image/jpeg" || mime === "image/png") && size > PHOTO_RESIZE_BYTES
}

export function fittedPhotoSize(
  width: number,
  height: number,
  maxEdge = PHOTO_MAX_EDGE,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 1, height: 1 }
  const longest = Math.max(width, height)
  if (longest <= maxEdge) return { width: Math.round(width), height: Math.round(height) }
  const scale = maxEdge / longest
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export function isRetryableReceiptFailure(status: number | null, networkError: boolean): boolean {
  if (networkError) return true
  return status === 429 || status === 502 || status === 504
}

export async function shrinkPhoto(file: File, mime: "image/jpeg" | "image/png"): Promise<File> {
  if (!shouldResizePhoto(mime, file.size) || typeof createImageBitmap !== "function") return file
  let bitmap: ImageBitmap | null = null
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
    const size = fittedPhotoSize(bitmap.width, bitmap.height)
    const canvas = document.createElement("canvas")
    canvas.width = size.width
    canvas.height = size.height
    const context = canvas.getContext("2d")
    if (!context) return file
    context.drawImage(bitmap, 0, 0, size.width, size.height)
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, mime, mime === "image/jpeg" ? 0.82 : undefined)
    })
    if (!blob || blob.size >= file.size) return file
    return new File([blob], file.name, { type: mime, lastModified: file.lastModified })
  } catch {
    return file
  } finally {
    bitmap?.close()
  }
}
