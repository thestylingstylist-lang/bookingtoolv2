// Checkout on marvberry.com: the Suite (monthly or a prepaid year) or the Atelier.
import type { Metadata } from "next"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/cutive-mono/400.css"
import CheckoutForm from "./checkout-form"
import { MVR_CSS } from "../resources/styles"
import { CHECKOUT_CSS } from "./styles"

export const metadata: Metadata = {
  title: { absolute: "Checkout · Marvberry" },
  alternates: { canonical: "/checkout" },
  robots: { index: false },
}

export default async function Checkout({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const { plan } = await searchParams
  const start = plan === "year" || plan === "atelier" ? plan : "monthly"
  return (
    <div className="mvr co">
      <header className="bar"><a className="bwm" href="/" aria-label="Marvberry" /></header>
      <main>
        <CheckoutForm start={start} stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""} />
      </main>
      <style>{MVR_CSS}</style>
      <style>{CHECKOUT_CSS}</style>
    </div>
  )
}
