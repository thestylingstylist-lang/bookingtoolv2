// The welcome questions a new owner answers right after paying, one at a time, Typeform style.
import type { Metadata } from "next"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/jost/300.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import { signToken } from "@/lib/store"
import { ownerStore } from "../manage/owner"
import Welcome, { type Saved } from "./welcome"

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
  }
  // Connect Stripe from here brings them back here, not to Settings.
  const connect = `/api/stripe/connect/start?t=${encodeURIComponent(signToken({ st: store.id, b: "w", x: Date.now() + 2 * 3600000 }))}`
  return (
    <Welcome
      saved={saved}
      slug={store.slug}
      connect={connect}
      connected={!!store.stripe_account_id}
      back={q.stripe === "connected" ? "connected" : q.stripe === "again" ? "again" : ""}
    />
  )
}
