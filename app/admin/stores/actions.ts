"use server"

import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { cookies } from "next/headers"
import { isAdminEmail } from "@/lib/admin"
import { OWNER_COOKIE, ownerFromCookie } from "@/lib/store"

async function isAdmin() {
  const { data: { user } } = await (await createClient()).auth.getUser()
  return !!user && isAdminEmail(user.email)
}
// The Marvberry team can edit any store; a shop owner only their own.
async function guard(storeId?: string) {
  if (await isAdmin()) return
  const owner = ownerFromCookie((await cookies()).get(OWNER_COOKIE)?.value)
  if (storeId && owner?.st === storeId) return
  redirect(storeId ? "/shop/login" : "/team")
}
function refresh(id: string) {
  revalidatePath(`/admin/stores/${id}`)
  revalidatePath("/shop/manage", "layout")
}
const S = (f: FormData, k: string) => String(f.get(k) ?? "").trim()
const cents = (v: string) => Math.max(0, Math.round(parseFloat(v.replace(/[$,]/g, "")) * 100) || 0)

export async function createStore(form: FormData) {
  if (!(await isAdmin())) redirect("/team")
  const name = S(form, "name")
  const slug = (S(form, "slug") || name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
  if (!name || !slug) return
  const { data } = await createAdminClient().from("stores").insert({ name, slug }).select("id").single()
  if (data) redirect(`/admin/stores/${data.id}`)
}

async function uploadImage(storeId: string, file: File | null): Promise<string | null> {
  if (!file || !file.size) return null
  const admin = createAdminClient()
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase()
  const path = `${storeId}/${crypto.randomUUID()}.${ext}`
  const { error } = await admin.storage.from("store-images").upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type || "image/jpeg" })
  if (error) return null
  return admin.storage.from("store-images").getPublicUrl(path).data.publicUrl
}

export async function saveStore(id: string, form: FormData) {
  await guard(id)
  const update: Record<string, string | boolean | null> = {
    name: S(form, "name"),
    intro: S(form, "intro") || null,
    membership_intro: S(form, "membership_intro") || null,
    contact_email: S(form, "contact_email") || null,
    booking_url: S(form, "booking_url") || null,
    logo_url: S(form, "logo_url") || null,
    banner_url: S(form, "banner_url") || null,
  }
  const rule = S(form, "who_can_post")
  if (["owner", "roles", "everyone"].includes(rule)) update.who_can_post = rule
  if (form.has("live_url")) { const u = S(form, "live_url"); update.live_url = /^https:\/\//.test(u) ? u : null }
  if (form.has("gift_field")) update.allow_gift = form.get("allow_gift") === "on"
  if (form.has("tax_field")) update.collect_tax = form.get("collect_tax") === "on"
  // The sign-in email: the owner can change her own. A new one must be typed twice and not belong to another store.
  const newEmail = S(form, "owner_email").toLowerCase()
  if (form.has("owner_email") && newEmail) {
    const { data: cur } = await createAdminClient().from("stores").select("owner_email").eq("id", id).maybeSingle()
    if (newEmail !== (cur?.owner_email ?? "").toLowerCase()) {
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail) && (!form.has("owner_email_again") || !S(form, "owner_email_again") || newEmail === S(form, "owner_email_again").toLowerCase())
      const { data: taken } = await createAdminClient().from("stores").select("id").eq("owner_email", newEmail).neq("id", id).maybeSingle()
      if (ok && !taken) update.owner_email = newEmail
    }
  }
  // Region lives with the store's page settings, so no new column is needed.
  // Region and shipping settings live with the store's page settings, so no new columns are needed.
  if (form.has("region") || form.has("ship_field")) {
    const { data: cur } = await createAdminClient().from("stores").select("page").eq("id", id).maybeSingle()
    const page: Record<string, string> = { ...((cur?.page as Record<string, string> | null) ?? {}) }
    if (form.has("region")) page.region = S(form, "region").slice(0, 8) || "US"
    if (form.has("checkout")) page.checkout = S(form, "checkout") === "page" ? "page" : "slide"
    if (form.has("ship_field")) for (const k of ["ship_name", "ship_street", "ship_street2", "ship_city", "ship_state", "ship_zip", "ship_oz", "ship_l", "ship_w", "ship_h", "ship_flat", "ship_carrier", "ship_handling"]) page[k] = S(form, k).slice(0, 120)
    ;(update as Record<string, unknown>).page = page
  }
  const logo = await uploadImage(id, form.get("logo_file") as File | null)
  const banner = await uploadImage(id, form.get("banner_file") as File | null)
  if (logo) update.logo_url = logo
  if (banner) update.banner_url = banner
  const { error } = await createAdminClient().from("stores").update(update).eq("id", id)
  // If a newer setting's column isn't in the database yet, still save everything else.
  if (error && /collect_tax/.test(error.message)) { delete update.collect_tax; await createAdminClient().from("stores").update(update).eq("id", id) }
  refresh(id)
}

// If the database is missing a newer column, leave out only that column and save the rest. Says whether the charge setting was left out.
async function retryWithout(row: Record<string, unknown>, message: string, run: (r: Record<string, unknown>) => PromiseLike<{ error: { message: string } | null }>): Promise<boolean> {
  let msg = message
  let droppedBilling = false
  for (let i = 0; i < 12; i++) {
    const col = msg.match(/'([a-z_]+)' column|column "?([a-z_]+)"? (?:of relation|does not exist)/)
    const name = col?.[1] ?? col?.[2]
    if (!name || !(name in row)) return droppedBilling
    if (name === "billing") droppedBilling = true
    delete row[name]
    const { error } = await run(row)
    if (!error) return droppedBilling
    console.error("[save product retry]", error.message)
    msg = error.message
  }
  return droppedBilling
}

export async function saveProduct(storeId: string, productId: string | null, form: FormData) {
  await guard(storeId)
  const admin = createAdminClient()
  // "A physical product" is stored as a product with a stock count: that's what tells checkout to ask for an address.
  const physical = S(form, "kind") === "physical"
  const kind = physical ? "digital" : ["digital", "membership", "external"].includes(S(form, "kind")) ? S(form, "kind") : "digital"
  const price = cents(S(form, "price"))
  const row: Record<string, unknown> = {
    store_id: storeId,
    kind,
    title: S(form, "title") || "Untitled",
    description: S(form, "description") || null,
    price_cents: price,
    image_url: S(form, "image_url") || null,
    external_url: S(form, "external_url") || null,
    active: form.get("active") === "on",
    position: parseInt(S(form, "position")) || 0,
    access: ["paid", "donation", "free"].includes(S(form, "access")) ? S(form, "access") : "paid",
  }
  if (form.has("billing")) row.billing = ["once", "week", "month", "3month", "6month", "year"].includes(S(form, "billing")) ? S(form, "billing") : "month"
  if (form.has("collection")) row.collection = S(form, "collection").slice(0, 60) || null
  if (form.has("category")) row.category = S(form, "category").slice(0, 60) || null
  if (form.has("vendor")) row.vendor = S(form, "vendor").slice(0, 80) || null
  if (form.has("sku")) row.sku = S(form, "sku").slice(0, 40) || null
  // Retail details: what it costs her, when to warn her, barcode, where it's kept, and sizes or colours with their own counts.
  if (form.has("sale")) { const c = parseFloat(S(form, "sale")); row.sale_cents = c > 0 ? Math.round(c * 100) : null }
  if (form.has("cost")) { const c = parseFloat(S(form, "cost")); row.cost_cents = c >= 0 ? Math.round(c * 100) : null }
  if (form.has("low_stock_at")) { const n = parseInt(S(form, "low_stock_at")); row.low_stock_at = n >= 0 ? n : null }
  if (form.has("barcode")) row.barcode = S(form, "barcode").slice(0, 40) || null
  if (form.has("location")) row.location = S(form, "location").slice(0, 60) || null
  if (form.has("variant_name_0")) {
    const vs: { name: string; stock: number | null; price_cents?: number }[] = []
    for (let i = 0; i < 8; i++) {
      const name = S(form, `variant_name_${i}`).slice(0, 40)
      const n = parseInt(S(form, `variant_qty_${i}`))
      // Its own price, if she gave one; otherwise it sells at the product's price.
      const pr = parseFloat(S(form, `variant_price_${i}`).replace(/[^0-9.]/g, ""))
      if (name) vs.push({ name, stock: Number.isFinite(n) && n >= 0 ? n : null, ...(Number.isFinite(pr) && pr >= 0 ? { price_cents: Math.round(pr * 100) } : {}) })
    }
    row.variants = vs.length ? vs : null
  }
  if (form.has("stock")) { const n = parseInt(S(form, "stock")); row.stock = Number.isFinite(n) && n >= 0 ? n : null }
  if (physical && row.stock == null) row.stock = 10
  if (S(form, "kind") === "digital" && form.has("kind")) { row.stock = null; row.variants = null }
  const img = await uploadImage(storeId, form.get("image_file") as File | null)
  if (img) row.image_url = img
  let dropped = false
  const filePath = S(form, "file_path")
  if (filePath) row.file_path = filePath
  if (productId) {
    const { data: old } = await admin.from("store_products").select("*").eq("id", productId).maybeSingle()
    // A new price, type or name gets a fresh price in the seller's Stripe next time it sells.
    if (old && (old.price_cents !== price || old.kind !== kind || old.title !== row.title || ("billing" in row && (old.billing ?? "month") !== row.billing))) row.stripe_price_id = null
    const { error } = await admin.from("store_products").update(row).eq("id", productId)
    // Until the "access" column exists, save everything else.
    if (error) { console.error("[save product]", error.message); dropped = await retryWithout(row, error.message, (r) => admin.from("store_products").update(r).eq("id", productId)) }
    // Check the charge setting really landed, so it can never quietly switch back.
    if (!dropped && "billing" in row) { const { data: chk } = await admin.from("store_products").select("*").eq("id", productId).maybeSingle(); if (chk && (chk as { billing?: string | null }).billing !== row.billing) dropped = true }
  } else {
    const { error } = await admin.from("store_products").insert(row)
    if (error) { console.error("[save product]", error.message); dropped = await retryWithout(row, error.message, (r) => admin.from("store_products").insert(r)) }
  }
  refresh(storeId)
  // Never drop a setting quietly: say so, so it can be fixed.
  if (dropped) { const { redirect } = await import("next/navigation"); redirect("/shop/manage/products?e=billing") }
}

export async function deleteProduct(storeId: string, productId: string) {
  await guard(storeId)
  await createAdminClient().from("store_products").delete().eq("id", productId).eq("store_id", storeId)
  refresh(storeId)
}

// A digital file goes straight from the browser to private storage, so large files are fine.
export async function fileUploadUrl(storeId: string, filename: string): Promise<{ path: string; url: string } | null> {
  await guard(storeId)
  const ext = (filename.split(".").pop() || "pdf").toLowerCase().replace(/[^a-z0-9]/g, "")
  const path = `${storeId}/${crypto.randomUUID()}.${ext}`
  const { data } = await createAdminClient().storage.from("store-files").createSignedUploadUrl(path)
  return data ? { path, url: data.signedUrl } : null
}

export async function saveSession(storeId: string, sessionId: string | null, form: FormData) {
  await guard(storeId)
  const date = S(form, "date")
  const time = S(form, "time") || "19:00"
  const { fromZonedTime } = await import("date-fns-tz")
  const row = {
    store_id: storeId,
    title: S(form, "title") || "Live session",
    starts_at: date ? fromZonedTime(`${date}T${time}:00`, "America/New_York").toISOString() : null,
    zoom_url: S(form, "zoom_url") || null,
    details: S(form, "details") || null,
    recording_url: S(form, "recording_url") || null,
  }
  const admin = createAdminClient()
  if (sessionId) await admin.from("store_sessions").update(row).eq("id", sessionId)
  else await admin.from("store_sessions").insert(row)
  refresh(storeId)
}

export async function deleteSession(storeId: string, sessionId: string) {
  await guard(storeId)
  await createAdminClient().from("store_sessions").delete().eq("id", sessionId).eq("store_id", storeId)
  refresh(storeId)
}

// The owner gives a member a role and tags; they show under the member's name.
export async function saveMember(storeId: string, email: string, form: FormData) {
  await guard(storeId)
  const tags = S(form, "tags").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 6)
  await createAdminClient().from("store_members").upsert(
    { store_id: storeId, email: email.toLowerCase(), role: S(form, "role") || null, tags },
    { onConflict: "store_id,email" },
  )
  refresh(storeId)
}

// "Go live": shows a Live now line with a Join button to members until she ends it.
export async function goLive(storeId: string, form: FormData) {
  await guard(storeId)
  const url = String(form.get("live_url") ?? "").trim()
  if (!/^https:\/\//.test(url)) return
  await createAdminClient().from("stores").update({ live_url: url, live_since: new Date().toISOString() }).eq("id", storeId)
  refresh(storeId)
}
export async function endLive(storeId: string) {
  await guard(storeId)
  await createAdminClient().from("stores").update({ live_since: null }).eq("id", storeId)
  refresh(storeId)
}

// Her page's words and photos. A blank field goes back to the design's original.
export async function savePage(storeId: string, form: FormData) {
  await guard(storeId)
  const { DORRAINE_FIELDS } = await import("@/lib/page-content")
  const admin = createAdminClient()
  const { data } = await admin.from("stores").select("page").eq("id", storeId).maybeSingle()
  const page: Record<string, string> = { ...((data?.page as Record<string, string> | null) ?? {}) }
  for (const f of DORRAINE_FIELDS) {
    if (f.kind === "photo") {
      const url = await uploadImage(storeId, form.get(f.key) as File | null)
      if (url) page[f.key] = url
      if (form.get(`${f.key}_reset`) === "on") delete page[f.key]
    } else if (form.has(f.key)) {
      const v = String(form.get(f.key) ?? "").replace(/\r/g, "").trim().slice(0, 1200)
      if (v) page[f.key] = v
      else delete page[f.key]
    }
  }
  await admin.from("stores").update({ page }).eq("id", storeId)
  refresh(storeId)
  const { data: st } = await admin.from("stores").select("slug").eq("id", storeId).maybeSingle()
  if (st?.slug) revalidatePath(`/store/${st.slug}`)
}

// Inventory: how many are left of each thing she ships herself. Blank means it never runs out.
export async function saveStock(storeId: string, form: FormData) {
  await guard(storeId)
  const admin = createAdminClient()
  const vids = new Set([...form.keys()].filter((k) => k.startsWith("vstock_")).map((k) => k.split("_")[1]))
  for (const id of vids) {
    const { data } = await admin.from("store_products").select("variants").eq("id", id).eq("store_id", storeId).maybeSingle()
    const vs = ((data?.variants as { name: string; stock: number | null }[] | null) ?? []).map((v, i) => { const n = parseInt(String(form.get(`vstock_${id}_${i}`) ?? "")); return { ...v, stock: Number.isFinite(n) && n >= 0 ? n : null } })
    await admin.from("store_products").update({ variants: vs }).eq("id", id).eq("store_id", storeId)
  }
  for (const [k, v] of form.entries()) {
    if (k.startsWith("vstock_")) continue
    if (!k.startsWith("stock_")) continue
    const n = parseInt(String(v))
    await admin.from("store_products").update({ stock: Number.isFinite(n) && n >= 0 ? n : null }).eq("id", k.slice(6)).eq("store_id", storeId)
  }
  refresh(storeId)
}

// The eye: hide a product from her store or show it again. Nothing is deleted.
export async function toggleProduct(storeId: string, productId: string, show: boolean) {
  await guard(storeId)
  await createAdminClient().from("store_products").update({ active: show }).eq("id", productId).eq("store_id", storeId)
  refresh(storeId)
  revalidatePath("/shop/manage/products")
}

// The type of account: which parts of Marvberry this store gets. Team only.
export async function saveParts(storeId: string, form: FormData) {
  if (!(await isAdmin())) redirect("/team")
  const { PARTS } = await import("@/lib/store")
  const on = PARTS.map(([k]) => k).filter((k) => form.get(k) === "on")
  if (!on.length) return
  const admin = createAdminClient()
  const { data } = await admin.from("stores").select("page, slug").eq("id", storeId).maybeSingle()
  const seats = String(Math.max(1, Math.min(50, parseInt(String(form.get("team_seats") ?? "1")) || 1)))
  const page: Record<string, string> = { ...((data?.page as Record<string, string> | null) ?? {}), parts: on.join(","), team_seats: seats }
  await admin.from("stores").update({ page }).eq("id", storeId)
  refresh(storeId)
  if (data?.slug) revalidatePath(`/store/${data.slug}`)
  revalidatePath("/shop/manage", "layout")
}
