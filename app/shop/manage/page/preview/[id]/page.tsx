// See a template as a full page, with her name and services in it, before she picks it.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/jost/300.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import StudioView from "@/app/studio/page-view"
import { services as bookable, mins } from "@/lib/booking"
import { storeProducts, usd, storeParts } from "@/lib/store"
import { BUILT_IN, savedTemplates, forStore, fits } from "@/lib/templates"
import { ownerStore } from "../../../owner"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Template preview", robots: { index: false } }

export default async function Preview({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ on?: string }> }) {
  const { id } = await params
  const phone = (await searchParams).on === "phone"
  const store = await ownerStore()
  const t = [...(await savedTemplates()), ...BUILT_IN].find((x) => x.id === id)
  if (!t || !fits(t.studio, storeParts(store.page))) notFound()
  const products = (await storeProducts(store.id)).filter((p) => p.active && p.kind !== "membership").map((p) => ({ id: p.id, title: p.title, image: p.image_url, price: p.access === "free" ? "Free" : p.access === "donation" ? "By donation" : usd(p.sale_cents && p.sale_cents < p.price_cents ? p.sale_cents : p.price_cents) }))
  const svcs = (await bookable(store.id)).map((s) => ({ id: s.id, name: s.name, category: s.category, time: mins(s.minutes), price: usd(s.price_cents), deposit: s.deposit_cents > 0 && s.deposit_cents < s.price_cents ? usd(s.deposit_cents) : null, desc: s.description, photo: s.image_url }))
  return (
    <div style={{ minHeight: "100vh", background: "#F6F3EE" }}>
      <div style={{ position: "sticky", top: 0, zIndex: 50, display: "flex", alignItems: "center", gap: 12, padding: "12px 20px", background: "rgba(251,250,248,.94)", backdropFilter: "blur(10px)", borderBottom: "1px solid #E3DFD9", fontFamily: "Jost, system-ui, sans-serif", fontSize: 13.5 }}>
        <a href="/shop/manage/page" style={{ color: "#8B867E", textDecoration: "none" }}>&larr; All templates</a>
        <span style={{ marginLeft: 8, color: "#22201D" }}>Previewing <b style={{ fontWeight: 500 }}>{t.name}</b> with your name and services. The sample photos are there until you add your own.</span>
        <span style={{ marginLeft: "auto", display: "flex", border: "1px solid #E3DFD9", borderRadius: 999, padding: 3 }}>
          {[["", "Computer"], ["phone", "Phone"]].map(([k, l]) => <a key={l} href={k ? "?on=phone" : "?"} style={{ padding: "7px 14px", borderRadius: 999, textDecoration: "none", background: phone === !!k ? "#22201D" : "transparent", color: phone === !!k ? "#fff" : "#5D5953" }}>{l}</a>)}
        </span>
        <a href={`/shop/manage/page/studio?t=${t.id}`} style={{ background: "#22201D", color: "#fff", borderRadius: 999, padding: "10px 20px", textDecoration: "none" }}>Use this template</a>
      </div>
      <div style={phone ? { maxWidth: 390, margin: "24px auto", borderRadius: 28, overflow: "hidden", border: "1px solid #E3DFD9", background: "#fff" } : undefined}>
        <StudioView studio={forStore(t.studio, store.name)} slug={store.slug} name={store.name} logo={store.logo_url} products={products} services={svcs} parts={storeParts(store.page)} />
      </div>
    </div>
  )
}
