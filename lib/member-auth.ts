import "server-only"
import crypto from "node:crypto"

// Member passwords for a store's members' area, stored only as salted scrypt hashes.
export function hashPassword(pw: string): string {
  const salt = crypto.randomBytes(16).toString("base64url")
  const hash = crypto.scryptSync(pw, salt, 32).toString("base64url")
  return `scrypt$${salt}$${hash}`
}

export function checkPassword(pw: string, stored: string | null | undefined): boolean {
  const [kind, salt, hash] = (stored ?? "").split("$")
  if (kind !== "scrypt" || !salt || !hash) return false
  const got = crypto.scryptSync(pw, salt, 32)
  const want = Buffer.from(hash, "base64url")
  return got.length === want.length && crypto.timingSafeEqual(got, want)
}
