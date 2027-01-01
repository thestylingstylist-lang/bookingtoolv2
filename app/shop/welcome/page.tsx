// The welcome questions a new owner answers right after paying, one at a time, Typeform style.
import type { Metadata } from "next"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/jost/300.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import { signToken, storeParts } from "@/lib/store"
import StudioView from "@/app/studio/page-view"
import { savedTemplates, withUpgrades, forStore, fits } from "@/lib/templates"
import { ownerStore } from "../manage/owner"
import Welcome, { type Saved, type Look } from "./welcome"

export const metadata: Metadata = { title: { absolute: "Welcome to Marvberry" }, robots: { index: false, follow: false } }
export const dynamic = "force-dynamic"

export default async function Page({ searchParams }: { searchParams: Promise<{ stripe?: string }> }) {
  const store = await ownerStore()
  const q = await searchParams
  const p = (store.page ?? {}) as Record<string, string>
  const saved: Saved = {
    owner_name: p.owner_name ?? "",
    business: p.ob_business || store.name,
    size: p.ob_size ?? "",
    revenue: p.ob_revenue ?? "",
    selling: p.ob_selling ?? "",
    status: p.ob_status ?? "",
    from: p.ob_from ?? "",
    bring: p.ob_bring ?? "",
    at: p.ob_at ?? "",
    look: p.ob_look ?? "",
  }
  // Their look, picked right here: small live previews of the templates that fit their plan, with their name on them.
  const parts = storeParts(store.page)
  const saved2 = await savedTemplates().catch(() => [])
  const looks: Look[] = [...saved2, ...withUpgrades(saved2)].filter((t) => fits(t.studio, parts)).slice(0, 6).map((t) => ({
    id: t.id,
    name: t.name,
    vibe: t.studio.vibe,
    preview: (
      <div style={{ width: 1280, transform: "scale(.25)", transformOrigin: "top left", pointerEvents: "none" }}>
        <StudioView studio={{ ...forStore(t.studio, store.name), motion: "none" }} slug={store.slug} name={store.name} logo={store.logo_url} products={[]} services={[]} parts={parts} />
      </div>
    ),
  }))
  // Connect Stripe from here brings them back here, not to Settings.
  const connect = `/api/stripe/connect/start?t=${encodeURIComponent(signToken({ st: store.id, b: "w", x: Date.now() + 2 * 3600000 }))}`
  return (
    <Welcome
      saved={saved}
      slug={store.slug}
      connect={connect}
      connected={!!store.stripe_account_id}
      back={q.stripe === "connected" ? "connected" : q.stripe === "again" ? "again" : ""}
      plan={p.plan ?? "jumpstart"}
      looks={looks}
    />
  )
}
