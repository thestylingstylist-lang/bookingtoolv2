"use server"
// Bring products over from another platform. The browser reads the file; this saves a few products at a time,
// copying each photo into her Marvberry storage so nothing breaks when the old shop closes.
import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { ownerStore } from "../../owner"
import type { Incoming } from "@/lib/importer"

async function copyImage(storeId: string, url: string): Promise<string | null> {
  try {
    const u = new URL(url)
    if (u.protocol !== "https:" && u.protocol !== "http:") return null
    const r = await fetch(u, { signal: AbortSignal.timeout(15000) })
    const type = r.headers.get("content-type") || ""
    if (!r.ok || !type.startsWith("image/")) return null
    const buf = Buffer.from(await r.arrayBuffer())
    if (buf.length > 12 * 1024 * 1024) return null
    const ext = type.split("/")[1]?.split(";")[0]?.replace("jpeg", "jpg") || "jpg"
    const path = `${storeId}/import-${crypto.randomUUID()}.${ext}`
    const db = createAdminClient()
    const { error } = await db.storage.from("store-images").upload(path, buf, { contentType: type })
    return error ? null : db.storage.from("store-images").getPublicUrl(path).data.publicUrl
  } catch { return null }
}

export async function importProducts(items: Incoming[], opts: { physical: boolean; count: number; hidden: boolean }): Promise<{ saved: number; photos: number }> {
  const store = await ownerStore()
  const db = createAdminClient()
  const { count: have } = await db.from("store_products").select("id", { count: "exact", head: true }).eq("store_id", store.id)
  let saved = 0, photos = 0
  for (const [i, p] of items.slice(0, 10).entries()) {
    const image = p.images[0] ? await copyImage(store.id, p.images[0]) : null
    if (image) photos++
    const variants = p.variants.length > 1 ? p.variants.slice(0, 8).map((v) => ({ name: v.name, stock: opts.physical ? v.stock ?? opts.count : v.stock, ...(v.price_cents != null ? { price_cents: v.price_cents } : {}) })) : null
    const row: Record<string, unknown> = {
      store_id: store.id, kind: "digital", title: p.title.slice(0, 160), description: p.description.slice(0, 5000) || null,
      price_cents: Math.max(0, p.price_cents), sale_cents: p.sale_cents && p.sale_cents < p.price_cents ? p.sale_cents : null,
      image_url: image, active: opts.hidden ? false : p.active, position: (have ?? 0) + saved + i,
      // Things that ship carry a count: that is what makes checkout ask for an address.
      stock: opts.physical ? (variants ? null : p.stock ?? opts.count) : null,
      variants, sku: p.sku?.slice(0, 40) || null, category: p.category?.slice(0, 60) || null, vendor: p.vendor?.slice(0, 80) || null, access: "paid",
    }
    const { error } = await db.from("store_products").insert(row)
    if (error) console.error("[import]", error.message)
    else saved++
  }
  revalidatePath("/shop/manage/products")
  revalidatePath(`/store/${store.slug}`, "layout")
  return { saved, photos }
}
