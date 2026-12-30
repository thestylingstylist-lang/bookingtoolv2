import "server-only"
// Two-step sign-in for store owners: after the password, Google or the emailed link, a 6-digit code from
// Google Authenticator (or any authenticator app). Secrets are kept encrypted, in a table only the server can read.
import crypto from "node:crypto"
import { cookies } from "next/headers"
import { authenticator } from "otplib"
import { createAdminClient } from "@/lib/supabase/admin"
import { signToken, readToken, OWNER_COOKIE } from "@/lib/store"

authenticator.options = { window: 1 }
export const PENDING_COOKIE = "mb_owner_2fa"
const key = () => crypto.createHash("sha256").update(`2fa:${process.env.ACCESS_SECRET || process.env.RESOURCE_ACCESS_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || ""}`).digest()

export function seal(plain: string) {
  const iv = crypto.randomBytes(12)
  const c = crypto.createCipheriv("aes-256-gcm", key(), iv)
  const body = Buffer.concat([c.update(plain, "utf8"), c.final()])
  return [iv, c.getAuthTag(), body].map((b) => b.toString("base64url")).join(".")
}
export function open(sealed: string | null | undefined): string | null {
  try {
    const [iv, tag, body] = (sealed ?? "").split(".").map((x) => Buffer.from(x, "base64url"))
    const d = crypto.createDecipheriv("aes-256-gcm", key(), iv)
    d.setAuthTag(tag)
    return Buffer.concat([d.update(body), d.final()]).toString("utf8")
  } catch { return null }
}

export async function ownerAuth(storeId: string): Promise<{ secret: string | null; pending: string | null }> {
  try {
    const { data } = await createAdminClient().from("store_owner_auth").select("totp_secret, totp_pending").eq("store_id", storeId).maybeSingle()
    return { secret: open(data?.totp_secret), pending: open(data?.totp_pending) }
  } catch { return { secret: null, pending: null } }
}

export const checkCode = (code: string, secret: string) => authenticator.check(code.replace(/\s/g, ""), secret)
export const newSecret = () => authenticator.generateSecret()
export const otpUrl = (email: string, secret: string) => authenticator.keyuri(email, "Marvberry Shop", secret)

const ownerCookie = (st: string, e: string) => [OWNER_COOKIE, signToken({ st, e, x: Date.now() + 30 * 86400000 }), { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/", maxAge: 30 * 86400 }] as const
const pendingCookie = (st: string, e: string, a = false) => [PENDING_COOKIE, signToken({ st, e, ...(a ? { a: 1 } : {}), x: Date.now() + 10 * 60000 }), { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/", maxAge: 600 }] as const

// Where she goes after the first step: straight in, or to the code page if two-step sign-in is on.
// Someone with more than one store lands on their stores, to pick one, unless they just picked it.
export async function afterFirstStep(storeId: string, email: string, picked = false): Promise<{ to: string; cookie: readonly [string, string, Record<string, unknown>] }> {
  const { secret } = await ownerAuth(storeId)
  let many = false
  if (!picked) {
    const { storesFor } = await import("@/lib/my-stores")
    many = (await storesFor(email)).length > 1
  }
  if (secret) return { to: "/shop/login/verify", cookie: pendingCookie(storeId, email, many) }
  return { to: many ? "/shop/manage/stores" : "/shop/manage", cookie: ownerCookie(storeId, email) }
}

export async function pendingOwner(): Promise<{ st: string; e: string; a: boolean } | null> {
  const t = readToken<{ st: string; e: string; a?: number; x: number }>((await cookies()).get(PENDING_COOKIE)?.value ?? null)
  return t?.st ? { st: t.st, e: t.e, a: t.a === 1 } : null
}
export { ownerCookie }
