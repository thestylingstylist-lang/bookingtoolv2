import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"

// The Marvberry resource library: free guides for agents, unlocked for 30 days by email.
export type Resource = { slug: string; n: string; title: string; line: string; file: string; cover: string | null; tag: string }

export const RESOURCES: Resource[] = [
  {
    slug: "cash-offer-guide",
    n: "001",
    title: "6 Steps to a Smarter Cash Offer",
    line: "A first-time buyer's guide to using cash with confidence. Fillable, with your name and brokerage on the cover.",
    file: "assets/resources/cash-offer-guide.pdf",
    cover: "/resources/cash-offer-guide-cover.jpg",
    tag: "Cash Offer Guide",
  },
]

export const ACCESS_COOKIE = "mb_access"
export const ACCESS_DAYS = 30

function secret() {
  const s = process.env.ACCESS_SECRET || process.env.RESOURCE_ACCESS_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!s) throw new Error("No signing secret for resource access")
  return s
}
const b64 = (s: string | Buffer) => Buffer.from(s).toString("base64url")

// A signed access token: who it's for and when it ends. Nothing is stored; the signature is the proof.
export function makeToken(email: string, days = ACCESS_DAYS): { token: string; expires: Date } {
  const expires = new Date(Date.now() + days * 86400000)
  const body = b64(JSON.stringify({ e: email.toLowerCase(), x: Math.floor(expires.getTime() / 1000) }))
  const sig = b64(createHmac("sha256", secret()).update(body).digest())
  return { token: `${body}.${sig}`, expires }
}

export function readToken(token: string | undefined | null): { email: string; expires: Date } | null {
  if (!token || token.length > 600) return null
  const [body, sig] = token.split(".")
  if (!body || !sig) return null
  const want = createHmac("sha256", secret()).update(body).digest()
  const got = Buffer.from(sig, "base64url")
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as { e: string; x: number }
    if (!p.e || !p.x || p.x * 1000 < Date.now()) return null
    return { email: p.e, expires: new Date(p.x * 1000) }
  } catch {
    return null
  }
}

// Kit: add the subscriber, save their personal access link, then tag them (the tag starts the email).
export async function sendToKit(o: { firstName: string; email: string; link: string; tag: string }): Promise<{ ok: boolean; why?: string }> {
  const key = process.env.KIT_API_KEY
  if (!key) return { ok: false, why: "no KIT_API_KEY" }
  const call = async (method: string, path: string, body?: unknown) => {
    const r = await fetch(`https://api.kit.com/v4${path}`, {
      method,
      headers: { "X-Kit-Api-Key": key, "Content-Type": "application/json", Accept: "application/json" },
      body: body ? JSON.stringify(body) : undefined,
      cache: "no-store",
    })
    const j = (await r.json().catch(() => ({}))) as Record<string, unknown>
    return { ok: r.ok, status: r.status, j }
  }
  try {
    const made = await call("POST", "/subscribers", { first_name: o.firstName, email_address: o.email, state: "active" })
    const id = (made.j.subscriber as { id?: number } | undefined)?.id
    if (!made.ok || !id) return { ok: false, why: `create ${made.status}` }
    const upd = await call("PUT", `/subscribers/${id}`, { first_name: o.firstName, email_address: o.email, fields: { resource_access_link: o.link } })
    if (!upd.ok) return { ok: false, why: `field ${upd.status}` }
    // "Cash Offer Guide" in Kit is tag 26972061; its tag starts the delivery email.
    let tagId = Number(process.env.KIT_RESOURCE_TAG_ID || (o.tag === "Cash Offer Guide" ? 26972061 : 0))
    if (!tagId) {
      const list = await call("GET", "/tags?per_page=1000")
      const found = ((list.j.tags as { id: number; name: string }[] | undefined) ?? []).find((t) => t.name.trim().toLowerCase() === o.tag.toLowerCase())
      tagId = found?.id ?? 0
      if (!tagId) {
        const created = await call("POST", "/tags", { name: o.tag })
        tagId = (created.j.tag as { id?: number } | undefined)?.id ?? 0
      }
    }
    if (!tagId) return { ok: false, why: "no tag" }
    // Signing up again: take the tag off first so Kit sends the email again with the new link.
    await call("DELETE", `/tags/${tagId}/subscribers/${id}`)
    const tagged = await call("POST", `/tags/${tagId}/subscribers`, { email_address: o.email })
    return tagged.ok ? { ok: true } : { ok: false, why: `tag ${tagged.status}` }
  } catch (e) {
    return { ok: false, why: e instanceof Error ? e.message : "network" }
  }
}
