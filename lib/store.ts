import "server-only"
import crypto from "node:crypto"
import type Stripe from "stripe"
import { createAdminClient } from "@/lib/supabase/admin"
import { stripe } from "@/lib/stripe"

// A seller's own shop on Marvberry. Everything is sold through the seller's own Stripe account
// (connected to Marvberry), so the money, receipts and customers are theirs.

export type Store = {
  id: string
  slug: string
  name: string
  intro: string | null
  logo_url: string | null
  banner_url: string | null
  stripe_account_id: string | null
  booking_url: string | null
  membership_intro: string | null
  contact_email: string | null
  owner_email?: string | null
  who_can_post?: string | null
  community?: import("./community").CommunityConfig | null
  live_url?: string | null
  allow_gift?: boolean | null
  collect_tax?: boolean | null
  page?: Record<string, string> | null
  returns_policy?: string | null
  emails?: { thanks?: string; refund?: string; manual?: string; shipped?: string } | null
  live_since?: string | null
  hero_title?: string | null
  hero_subtitle?: string | null
  quote?: string | null
  quote_by?: string | null
  hero_front_url?: string | null
  hero_tagline?: string | null
  seo?: import("./seo").Seo | null
}

export type StoreProduct = {
  id: string
  store_id: string
  kind: "digital" | "membership" | "external"
  title: string
  description: string | null
  price_cents: number
  image_url: string | null
  file_path: string | null
  external_url: string | null
  stripe_price_id: string | null
  active: boolean
  position: number
  access?: "paid" | "donation" | "free" | null
  stock?: number | null
  collection?: string | null
  category?: string | null
  vendor?: string | null
  sku?: string | null
  sale_cents?: number | null
  cost_cents?: number | null
  low_stock_at?: number | null
  barcode?: string | null
  location?: string | null
  variants?: { name: string; stock: number | null; price_cents?: number | null }[] | null
  billing?: string | null
}

// How often a membership charges. The owner picks one; that's all the customer sees.
export const BILLING = {
  month: { label: "Every month", short: "Monthly", per: " a month", rec: { interval: "month" as const, interval_count: 1 } },
  once: { label: "One time only", short: "One time", per: " one time", rec: null },
  week: { label: "Every week", short: "Weekly", per: " a week", rec: { interval: "week" as const, interval_count: 1 } },
  "3month": { label: "Every 3 months", short: "Every 3 months", per: " every 3 months", rec: { interval: "month" as const, interval_count: 3 } },
  "6month": { label: "Every 6 months", short: "Every 6 months", per: " every 6 months", rec: { interval: "month" as const, interval_count: 6 } },
  year: { label: "Every year", short: "Yearly", per: " a year", rec: { interval: "year" as const, interval_count: 1 } },
}
export type Billing = keyof typeof BILLING
export const billingOf = (p: { kind: string; billing?: string | null }) => (p.kind === "membership" && p.billing && p.billing in BILLING ? (p.billing as Billing) : "month")
// The words after a membership's price, like " a month" or " one time".
export const perWords = (p: { kind: string; billing?: string | null }) => (p.kind === "membership" ? BILLING[billingOf(p)].per : "")

// When an item counts as running low: her own number, or 3 if she hasn't set one.
export const lowAt = (p: { low_stock_at?: number | null }) => p.low_stock_at ?? 3
// Sizes or colours a buyer picks from. Each can have its own price; without one it sells at the product's price.
// In the bag and at checkout an option is "<product id>~<number>".
export function optionsOf(p: { id: string; price_cents: number; sale_cents?: number | null; variants?: { name: string; stock: number | null; price_cents?: number | null }[] | null }) {
  const base = p.sale_cents && p.sale_cents < p.price_cents ? p.sale_cents : p.price_cents
  return (p.variants ?? []).length > 1 ? p.variants!.map((v, i) => ({ id: `${p.id}~${i}`, name: v.name, cents: v.price_cents != null && v.price_cents >= 0 ? v.price_cents : base, out: v.stock === 0 })) : []
}
export const splitOption = (id: string) => { const [pid, n] = id.split("~"); return { pid, n: n === undefined ? null : parseInt(n) } }
export const stockOf = (p: { stock?: number | null; variants?: { stock: number | null }[] | null }) => (p.variants?.length ? p.variants.reduce((a, v) => a + (v.stock ?? 0), 0) : p.stock ?? null)

export type StoreSession = {
  id: string
  store_id: string
  title: string
  starts_at: string | null
  zoom_url: string | null
  details: string | null
  recording_url: string | null
  place?: string | null
}

const db = () => createAdminClient()

export async function storeBySlug(slug: string): Promise<Store | null> {
  const { data } = await db().from("stores").select("*").eq("slug", slug).maybeSingle()
  return (data as Store) ?? null
}

export async function storeById(id: string): Promise<Store | null> {
  const { data } = await db().from("stores").select("*").eq("id", id).maybeSingle()
  return (data as Store) ?? null
}

export async function storeProducts(storeId: string, all = false): Promise<StoreProduct[]> {
  let q = db().from("store_products").select("*").eq("store_id", storeId)
  if (!all) q = q.eq("active", true)
  const { data } = await q.order("position").order("created_at")
  return (data as StoreProduct[]) ?? []
}

export async function storeSessions(storeId: string): Promise<StoreSession[]> {
  const { data } = await db().from("store_sessions").select("*").eq("store_id", storeId).order("starts_at", { ascending: true, nullsFirst: false })
  return (data as StoreSession[]) ?? []
}

export const usd = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`

// The product's price in the seller's Stripe account, made the first time it's sold.
export async function priceFor(store: Store, p: StoreProduct): Promise<string> {
  if (p.stripe_price_id) return p.stripe_price_id
  const s = stripe()
  if (!store.stripe_account_id) throw new Error("This store has no Stripe connected.")
  const acct = { stripeAccount: store.stripe_account_id }
  const product = await s.products.create({ name: p.title, metadata: { store_product_id: p.id, kind: p.kind } }, acct)
  const price = await s.prices.create(
    {
      product: product.id,
      currency: "usd",
      unit_amount: p.price_cents,
      ...(p.kind === "membership" && BILLING[billingOf(p)].rec ? { recurring: BILLING[billingOf(p)].rec! } : {}),
      metadata: { store_product_id: p.id },
    },
    acct,
  )
  await db().from("store_products").update({ stripe_price_id: price.id }).eq("id", p.id)
  return price.id
}

// ---- Signed tokens: member sign-in links and the member's cookie ----

function secret() {
  const s = process.env.ACCESS_SECRET || process.env.RESOURCE_ACCESS_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!s) throw new Error("No signing secret")
  return s
}

export function signToken(data: Record<string, string | number>): string {
  const body = Buffer.from(JSON.stringify(data)).toString("base64url")
  const sig = crypto.createHmac("sha256", secret()).update(body).digest("base64url")
  return `${body}.${sig}`
}

export function readToken<T extends { x: number }>(token: string | undefined | null): T | null {
  if (!token) return null
  const [body, sig] = token.split(".")
  if (!body || !sig) return null
  const good = crypto.createHmac("sha256", secret()).update(body).digest("base64url")
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString()) as T
    return data.x > Date.now() ? data : null
  } catch {
    return null
  }
}

export const memberCookie = (slug: string) => `mb_member_${slug.replace(/[^a-z0-9]/gi, "_")}`

// ---- What a customer owns, read straight from the seller's Stripe ----

export type Owned = { productIds: Set<string>; member: boolean; customerIds: string[] }

export async function ownedBy(store: Store, email: string): Promise<Owned> {
  const out: Owned = { productIds: new Set(), member: false, customerIds: [] }
  if (!email) return out
  // Free things are open to anyone signed in.
  const all = await storeProducts(store.id, true)
  for (const p of all) if (p.access === "free" && p.active) { if (p.kind === "membership") out.member = true; else out.productIds.add(p.id) }
  if (!store.stripe_account_id) return out
  const s = stripe()
  const acct = { stripeAccount: store.stripe_account_id }
  const products = await storeProducts(store.id, true)
  const byPrice = new Map(products.filter((p) => p.stripe_price_id).map((p) => [p.stripe_price_id!, p]))

  // Paid purchases.
  const sessions = await s.checkout.sessions.list({ customer_details: { email }, status: "complete", limit: 100 }, acct)
  for (const cs of sessions.data) {
    if (cs.payment_status !== "paid" && cs.payment_status !== "no_payment_required") continue
    for (const id of (cs.metadata?.donated ?? "").split(",")) if (id && products.some((p) => p.id === id && p.kind === "digital")) out.productIds.add(id)
    // A membership paid one time only: theirs for good.
    if (cs.metadata?.member_once && products.some((p) => p.id === cs.metadata?.member_once && p.kind === "membership")) out.member = true
    const items = await s.checkout.sessions.listLineItems(cs.id, { limit: 100 }, acct)
    for (const li of items.data) {
      const p = li.price?.id ? byPrice.get(li.price.id) : undefined
      if (p && p.kind === "digital") out.productIds.add(p.id)
    }
  }

  // An active membership.
  const customers = await s.customers.list({ email, limit: 20 }, acct)
  out.customerIds = customers.data.map((c) => c.id)
  const memberPrices = new Set(products.filter((p) => p.kind === "membership" && p.stripe_price_id).map((p) => p.stripe_price_id!))
  for (const c of customers.data) {
    const subs = await s.subscriptions.list({ customer: c.id, status: "all", limit: 20 }, acct)
    if (subs.data.some((sub: Stripe.Subscription) => ["active", "trialing", "past_due"].includes(sub.status) && (sub.items.data.some((i) => memberPrices.has(i.price.id)) || !!sub.metadata?.membership))) {
      out.member = true
    }
  }
  return out
}

// A short-lived link to a digital product's file.
export async function fileLink(path: string, filename?: string, view = false): Promise<string | null> {
  const { data } = await db().storage.from("store-files").createSignedUrl(path, 120, filename && !view ? { download: filename } : undefined)
  return data?.signedUrl ?? null
}

// What a download is, for the buyer: its type and size, read from storage.
export async function fileInfo(path: string): Promise<{ type: string; size: string } | null> {
  try {
    const dir = path.split("/").slice(0, -1).join("/"), name = path.split("/").pop()!
    const { data } = await db().storage.from("store-files").list(dir, { search: name, limit: 5 })
    const f = data?.find((x) => x.name === name)
    const bytes = Number((f?.metadata as { size?: number } | undefined)?.size ?? 0)
    const ext = (name.split(".").pop() ?? "").toUpperCase()
    const TYPE: Record<string, string> = { PDF: "PDF", EPUB: "eBook", ZIP: "Zip file", MP3: "Audio", M4A: "Audio", WAV: "Audio", MP4: "Video", MOV: "Video", PNG: "Image", JPG: "Image", JPEG: "Image", DOCX: "Word file", XLSX: "Spreadsheet", PPTX: "Slides", KEY: "Keynote", PSD: "Photoshop file", AI: "Illustrator file", CSV: "Spreadsheet" }
    const size = bytes ? (bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`) : ""
    return { type: TYPE[ext] ?? (ext ? `${ext} file` : "File"), size }
  } catch { return null }
}

// Shop owners sign in by email link; this cookie remembers which store they run.
export const OWNER_COOKIE = "mb_owner"
export function ownerFromCookie(value: string | undefined | null): { st: string; e: string; team?: boolean } | null {
  const t = readToken<{ st: string; e: string; x: number; tm?: number }>(value ?? null)
  // tm: opened by the Marvberry team from Team › Stores, so it works before the store has an owner email.
  return t && t.st ? { st: t.st, e: t.e, team: t.tm === 1 } : null
}

// Community members: who they are to the shop owner (role, tags) and when they last came by.
export type StoreMember = { id: string; store_id: string; email: string; name: string | null; role: string | null; tags: string[]; last_seen: string | null; has_password?: boolean }
// Never the password hash: only whether one is set.
const MEMBER_COLS = "id, store_id, email, name, role, tags, last_seen"
const clean = (r: Record<string, unknown>): StoreMember => { const { password_hash, ...rest } = r; return { ...(rest as StoreMember), has_password: !!password_hash } }
export async function seenMember(storeId: string, email: string) {
  try {
    await db().from("store_members").upsert({ store_id: storeId, email, last_seen: new Date().toISOString() }, { onConflict: "store_id,email" })
  } catch {}
}
export async function storeMember(storeId: string, email: string): Promise<StoreMember | null> {
  try {
    const { data } = await db().from("store_members").select("*").eq("store_id", storeId).eq("email", email).maybeSingle()
    return data ? clean(data) : null
  } catch { return null }
}
export async function storeMembers(storeId: string): Promise<StoreMember[]> {
  try {
    const { data } = await db().from("store_members").select(MEMBER_COLS).eq("store_id", storeId)
    return (data as unknown as StoreMember[]) ?? []
  } catch { return [] }
}
// Paying members, read live from the owner's Stripe: email, name, whether the membership is still running.
export async function stripeMembers(store: Store): Promise<{ email: string; name: string | null; active: boolean; since: number; gift: number }[]> {
  if (!store.stripe_account_id) return []
  try {
    const acct = { stripeAccount: store.stripe_account_id }
    const subs = await stripe().subscriptions.list({ status: "all", limit: 100, expand: ["data.customer"] }, acct)
    const out = new Map<string, { email: string; name: string | null; active: boolean; since: number; gift: number }>()
    for (const s of subs.data) {
      const c = s.customer as { email?: string | null; name?: string | null; deleted?: boolean }
      const email = (c && !c.deleted && c.email ? c.email : "").toLowerCase()
      if (!email) continue
      const active = ["active", "trialing", "past_due"].includes(s.status)
      const prev = out.get(email)
      if (!prev || active) out.set(email, { email, name: c.name ?? null, active: active || !!prev?.active, since: s.created, gift: active ? Number(s.metadata?.gift) || 0 : 0 })
    }
    // Members who paid one time only: theirs for good, so they count as active members too.
    const paid = await stripe().checkout.sessions.list({ status: "complete", limit: 100 }, acct)
    for (const cs of paid.data) {
      if (!cs.metadata?.member_once || (cs.payment_status !== "paid" && cs.payment_status !== "no_payment_required")) continue
      const email = (cs.customer_details?.email ?? "").toLowerCase()
      if (!email) continue
      const prev = out.get(email)
      out.set(email, { email, name: prev?.name ?? cs.customer_details?.name ?? null, active: true, since: Math.min(prev?.since ?? cs.created, cs.created), gift: prev?.gift ?? 0 })
    }
    return [...out.values()]
  } catch (e) {
    console.error("[store members]", e)
    return []
  }
}

// A member's running membership and their monthly gift on it, if any.
export async function memberGift(store: Store, email: string): Promise<{ sub: Stripe.Subscription; item: Stripe.SubscriptionItem | null; giftProduct: string | null; cents: number } | null> {
  if (!store.stripe_account_id || !email) return null
  const s = stripe()
  const acct = { stripeAccount: store.stripe_account_id }
  const products = await storeProducts(store.id, true)
  const memberPrices = new Set(products.filter((p) => p.kind === "membership" && p.stripe_price_id).map((p) => p.stripe_price_id!))
  for (const c of (await s.customers.list({ email, limit: 20 }, acct)).data) {
    for (const sub of (await s.subscriptions.list({ customer: c.id, status: "active", limit: 20 }, acct)).data) {
      if (!sub.metadata?.membership && !sub.items.data.some((i) => memberPrices.has(i.price.id))) continue
      for (const it of sub.items.data) {
        if (memberPrices.has(it.price.id)) continue
        const prod = await s.products.retrieve(typeof it.price.product === "string" ? it.price.product : it.price.product.id, {}, acct)
        if (prod.name === "Monthly gift") return { sub, item: it, giftProduct: prod.id, cents: it.price.unit_amount ?? 0 }
      }
      return { sub, item: null, giftProduct: null, cents: 0 }
    }
  }
  return null
}

// She's live from the moment she taps "Go live" until she ends it; after 6 hours it switches off on its own in case she forgets.
export function liveNow(store: Store): string | null {
  if (!store.live_url || !store.live_since) return null
  return Date.now() - new Date(store.live_since).getTime() < 6 * 3600000 ? store.live_url : null
}

// What a store's plan includes: shop, community, booking. Set by the Marvberry team. Blank means all three.
export const PARTS = [["shop", "Shop"], ["community", "Community"], ["booking", "Booking"]] as const
export type Part = (typeof PARTS)[number][0]
// What they picked in setup ("What are you building?"), as parts. Coaching runs on booking.
export const partsFromSelling = (selling?: string | null): Part[] => {
  const map: Record<string, Part> = { shop: "shop", booking: "booking", coaching: "booking", community: "community" }
  return [...new Set((selling ?? "").split(",").map((x) => map[x.trim().toLowerCase()]).filter((x): x is Part => !!x))]
}
export const storeParts = (page?: Record<string, string> | null): Part[] => {
  const v = (page?.parts ?? "").split(",").filter((p): p is Part => PARTS.some(([k]) => k === p))
  if (v.length) return v
  // Not set by the team: follow what the owner chose in setup, so they only see what their plan includes.
  const picked = partsFromSelling(page?.ob_selling)
  return picked.length ? picked : PARTS.map(([k]) => k)
}
