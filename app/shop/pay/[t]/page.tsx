// The payment link Marvberry sends a new store owner: her Marvberry Shop plan, paid on our own checkout, no sign-in.
import type { Metadata } from "next"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import { storeById, readToken } from "@/lib/store"
import { CO_CSS } from "@/app/store/checkout-css"
import { startShopPlanByLink } from "@/app/shop/manage/settings/billing"
import PlanCheckout from "../../plan/plan-checkout"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: { absolute: "Checkout · Marvberry Shop" }, robots: { index: false } }

export default async function Page({ params }: { params: Promise<{ t: string }> }) {
  const { t } = await params
  const tok = readToken<{ st: string; e: string; k: string; x: number }>(decodeURIComponent(t))
  const store = tok?.k === "pay" ? await storeById(tok.st) : null
  if (!store) return <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", fontFamily: "Jost, sans-serif", padding: 24, textAlign: "center" }}><p>This payment link has expired. Ask Marvberry for a new one at team@marvberry.com.</p></main>
  return (
    <>
      <PlanCheckout store={store.name} stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""} start={startShopPlanByLink.bind(null, decodeURIComponent(t))} />
      <style>{`html,body{margin:0;background:#FBFCF9}${CO_CSS}`}</style>
    </>
  )
}
