// Marvberry's own checkout: one question at a time, the order always on the right.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import { storeBySlug, storeProducts, usd, BILLING, billingOf, optionsOf } from "@/lib/store"
import { CheckoutFlow } from "./checkout-ui"
import { CO_CSS } from "../../checkout-css"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const store = await storeBySlug((await params).slug)
  return { title: { absolute: store ? `Checkout · ${store.name}` : "Checkout" }, robots: { index: false } }
}

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const store = await storeBySlug((await params).slug)
  if (!store) notFound()
  const products = (await storeProducts(store.id)).filter((p) => p.kind !== "external" && p.access !== "free")
  const onSale = (p: (typeof products)[number]) => !!p.sale_cents && p.sale_cents < p.price_cents && p.kind !== "membership"
  const items = products.flatMap((p) => { const one = {
    id: p.id,
    kind: p.kind,
    title: p.title,
    image: p.image_url,
    access: p.access ?? "paid",
    // Something she mails herself (it has a stock count): checkout asks where to send it.
    ...(p.kind === "membership" ? { every: BILLING[billingOf(p)].short } : {}),
    ship: p.stock != null || (p.variants?.length ?? 0) > 0,
    cents: p.access === "donation" ? 0 : onSale(p) ? p.sale_cents! : p.price_cents,
    price: p.access === "donation" ? "By donation" : usd(onSale(p) ? p.sale_cents! : p.price_cents),
  }
  // Each size or colour is its own line in the bag, at its own price.
  return [one, ...optionsOf(p).map((o) => ({ ...one, id: o.id, title: `${p.title} · ${o.name}`, cents: o.cents, price: usd(o.cents) }))] })
  return (
    <>
      <CheckoutFlow slug={store.slug} name={store.name} logo={store.logo_url} items={items} gift={!!store.allow_gift} stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""} ready={!!store.stripe_account_id} />
      <style>{`html,body{margin:0;background:#FBFCF9}${CO_CSS}`}</style>
    </>
  )
}
