// A store given as a gift: the note, the finished website, and one button to claim it.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/jost/400.css"
import "@fontsource/mrs-saint-delafield/400.css"
import { createAdminClient } from "@/lib/supabase/admin"
import { storeById, storeParts } from "@/lib/store"
import { giftById } from "@/lib/gifts"
import Experience from "./experience"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: { absolute: "A gift for you" }, robots: { index: false } }

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const gift = await giftById(id)
  const store = gift ? await storeById(gift.store_id) : null
  if (!gift || !store) notFound()
  const db = createAdminClient()
  const parts = storeParts(store.page)
  const [svc, products] = await Promise.all([
    parts.includes("booking") ? db.from("store_services").select("id", { count: "exact", head: true }).eq("store_id", store.id).eq("active", true) : Promise.resolve({ count: 0 }),
    parts.includes("shop") ? db.from("store_products").select("id", { count: "exact", head: true }).eq("store_id", store.id) : Promise.resolve({ count: 0 }),
  ])
  const done = [
    "Your website, designed",
    ...(svc.count ? [`Your ${svc.count} services, with prices and times`] : []),
    ...(parts.includes("booking") ? ["Online booking, ready for clients"] : []),
    ...(products.count ? [`Your ${products.count} products`] : []),
    ...(parts.includes("community") ? ["Your community space"] : []),
  ]
  const left = parts.includes("booking") ? [{ title: "Bring your clients", text: "Your client list and visit history are still in your old booking tool. Once you sign in, go to Booking, then Clients, then Bring clients over. It shows you where to download them. In Acuity, it's Clients, then Import/Export." }] : []
  return <Experience id={gift.id} toName={gift.to_name ?? ""} fromName={gift.from_name ?? ""} message={gift.message ?? ""} months={gift.months} claimed={!!gift.claimed_at} store={store.name} url={`/store/${store.slug}`} done={done} left={left} />
}
