// A seller's storefront on Marvberry: their logo, their products, their membership, one cart.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/inter/400.css"
import "@fontsource/inter/500.css"
import { storeBySlug, storeProducts, usd } from "@/lib/store"
import { StoreFront, type Item } from "./store-ui"
import { STORE_CSS } from "../styles"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const store = await storeBySlug((await params).slug)
  return { title: { absolute: store?.name ?? "Store" }, description: store?.intro?.slice(0, 160) ?? undefined, icons: store?.logo_url ? { icon: store.logo_url } : undefined }
}

export default async function StorePage({ params }: { params: Promise<{ slug: string }> }) {
  const store = await storeBySlug((await params).slug)
  if (!store) notFound()
  const products = await storeProducts(store.id)
  const toItem = (p: (typeof products)[number]): Item => ({ id: p.id, kind: p.kind, title: p.title, description: p.description, price: usd(p.price_cents), cents: p.price_cents, image: p.image_url, external_url: p.external_url })
  const membership = products.find((p) => p.kind === "membership")
  return (
    <div className="st">
      <header className="top">
        <a className="logo" href={`/store/${store.slug}`}>{store.logo_url ? <img src={store.logo_url} alt={store.name} /> : <b>{store.name}</b>}</a>
        <nav className="nav" style={{ marginRight: 110 }}>
          <a href={`/store/${store.slug}/members`}>Members</a>
        </nav>
      </header>
      {store.banner_url && <div className="banner"><img src={store.banner_url} alt="" /></div>}
      <div className="wrap">
        <section className="intro">
          <h1>Welcome to {store.name}</h1>
          {store.intro && <p>{store.intro}</p>}
        </section>
        <StoreFront
          slug={store.slug}
          items={products.filter((p) => p.kind !== "membership").map(toItem)}
          membership={membership ? toItem(membership) : null}
          membershipIntro={store.membership_intro}
          stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""}
          ready={!!store.stripe_account_id}
        />
      </div>
      <footer className="foot">
        <span>© {new Date().getFullYear()} {store.name}</span>
        {store.contact_email && <a href={`mailto:${store.contact_email}`}>{store.contact_email}</a>}
      </footer>
      <style>{STORE_CSS}</style>
    </div>
  )
}
