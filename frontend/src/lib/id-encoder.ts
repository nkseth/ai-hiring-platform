// Simple encryption/decryption for job IDs
const ENCRYPTION_KEY = "job-id-key-2024" // In production, use environment variable

export function encryptJobId(id: number): string {
  // Simple base64 encoding with salt for obfuscation
  const salted = `${id}-${ENCRYPTION_KEY}`
  return Buffer.from(salted)
    .toString("base64")
    .replace(/[+/=]/g, (match) => {
      switch (match) {
        case "+":
          return "-"
        case "/":
          return "_"
        case "=":
          return ""
        default:
          return match
      }
    })
}

export function decryptJobId(encrypted: string): number | null {
  try {
    // Reverse the URL-safe base64 encoding
    const base64 = encrypted.replace(/[-_]/g, (match) => {
      switch (match) {
        case "-":
          return "+"
        case "_":
          return "/"
        default:
          return match
      }
    })

    // Add padding if needed
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4)

    const decoded = Buffer.from(padded, "base64").toString()
    const [idStr] = decoded.split(`-${ENCRYPTION_KEY}`)

    const id = Number.parseInt(idStr, 10)
    return isNaN(id) ? null : id
  } catch {
    return null
  }
}
