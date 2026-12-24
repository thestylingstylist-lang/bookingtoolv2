// Her Marvberry plan, paid on the same checkout her customers use: order on the right, card box on the left.
import type { Metadata } from "next"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import { ownerStore } from "../manage/owner"
import { CO_CSS } from "@/app/store/checkout-css"
import PlanCheckout from "./plan-checkout"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: { absolute: "Checkout · Marvberry Shop" }, robots: { index: false } }

export default async function Page() {
  const store = await ownerStore()
  return (
    <>
      <PlanCheckout store={store.name} stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""} />
      <style>{`html,body{margin:0;background:#FBFCF9}${CO_CSS}`}</style>
    </>
  )
}
