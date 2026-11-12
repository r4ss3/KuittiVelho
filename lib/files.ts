export type ReceiptMime = "application/pdf" | "image/jpeg" | "image/png"
export type ReceiptExtension = "pdf" | "jpg" | "png"

const EXTENSIONS: Record<ReceiptMime, ReceiptExtension> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
}

export function extensionForMime(mime: ReceiptMime): ReceiptExtension {
  return EXTENSIONS[mime]
}

export function detectReceiptType(bytes: Uint8Array): ReceiptMime | null {
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46
  ) {
    return "application/pdf"
  }

  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg"
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png"
  }

  return null
}

/**
 * Luottaa tiedoston alkutavuihin. Selaimen ilmoittama tyyppi saa olla tyhjä,
 * mutta jos se on tunnettu, sen on täsmättävä sisältöön.
 */
export function resolveReceiptType(bytes: Uint8Array, declaredType: string): ReceiptMime | null {
  const detected = detectReceiptType(bytes)
  if (!detected) return null

  const declared = declaredType.trim().toLowerCase()
  if (declared === "" || declared === "application/octet-stream") return detected
  if (declared === "image/jpg" || declared === "image/pjpeg") {
    return detected === "image/jpeg" ? detected : null
  }
  if (declared === detected) return detected
  return null
}
