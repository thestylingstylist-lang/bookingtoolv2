// Design Studio: build the store's page right on the page.
import type { Metadata } from "next"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/jost/300.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import { storeProducts, usd, storeParts } from "@/lib/store"
import { services as bookable, mins } from "@/lib/booking"
import { readStudio } from "@/lib/studio"
import { BUILT_IN, savedTemplates, forStore, KINDS } from "@/lib/templates"
import { ownerStore } from "../../owner"
import StudioEditor from "./editor"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Design Studio", robots: { index: false } }

export default async function Page() {
  const store = await ownerStore()
  const products = (await storeProducts(store.id)).filter((p) => p.active && p.kind !== "membership").map((p) => ({ id: p.id, title: p.title, image: p.image_url, price: p.access === "free" ? "Free" : p.access === "donation" ? "By donation" : usd(p.sale_cents && p.sale_cents < p.price_cents ? p.sale_cents : p.price_cents) }))
  const svcs = (await bookable(store.id)).map((s) => ({ id: s.id, name: s.name, category: s.category, time: mins(s.minutes), price: usd(s.price_cents), deposit: s.deposit_cents > 0 && s.deposit_cents < s.price_cents ? usd(s.deposit_cents) : null, desc: s.description, photo: s.image_url }))
  const templates = [...(await savedTemplates()), ...BUILT_IN].map((t) => ({ id: t.id, name: t.name, kind: KINDS.find(([k]) => k === t.kind)?.[1] ?? t.kind, studio: forStore(t.studio, store.name) }))
  return <StudioEditor templates={templates} initial={readStudio(store.page, store.name)} live={store.page?.template === "studio"} slug={store.slug} name={store.name} logo={store.logo_url} products={products} services={svcs} parts={storeParts(store.page)} />
}
