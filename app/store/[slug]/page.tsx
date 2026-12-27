import { pageText } from "@/lib/page-content"
// A seller's storefront on Marvberry: their pictures, their journals, their membership, one cart.
import type { Metadata } from "next"
import { seoOf, seoTitle, businessData } from "@/lib/seo"
import { services as servicesOf } from "@/lib/booking"
import { notFound } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/im-fell-english/400.css"
import "@fontsource/im-fell-english/400-italic.css"
import "@fontsource/pinyon-script/400.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import "@fontsource/courier-prime/400.css"
import { cookies } from "next/headers"
import { storeBySlug, storeProducts, usd, readToken, memberCookie, BILLING, billingOf, storeParts } from "@/lib/store"
import { StoreFront, type Item } from "./store-ui"
import { STORE_CSS } from "../styles"
import "@fontsource/jost/300.css"
import StudioView from "@/app/studio/page-view"
import { readStudio } from "@/lib/studio"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const store = await storeBySlug((await params).slug)
  const seo = seoOf(store?.seo)
  const title = store?.name ?? "Store"
  const description = (store?.intro || store?.hero_subtitle || store?.membership_intro || (store && !storeParts(store.page).includes("shop") ? (storeParts(store.page).includes("booking") ? `Book with ${title}.` : `Join ${title}.`) : `Shop ${title}.`)).slice(0, 160)
  const said = seo.description || description
  const pic = seo.share || store?.banner_url || store?.hero_front_url || store?.logo_url
  // Her store's own name, words and photo when the link is shared, with a quiet "on Marvberry" after her name.
  const share = `${title} on Marvberry`
  // Her own search title, description and site icon from Design › SEO, when she's set them.
  const icon = seo.icon || store?.logo_url
  return {
    title: { absolute: store ? seoTitle(store.name, seo) : title },
    description: said,
    alternates: { canonical: `https://www.marvberry.com/store/${store?.slug ?? ""}` },
    icons: icon ? { icon, apple: icon } : undefined,
    openGraph: { type: "website", siteName: "Marvberry", title: share, description: said, ...(pic ? { images: [pic] } : {}) },
    twitter: { card: pic ? "summary_large_image" : "summary", title: share, description: said, ...(pic ? { images: [pic] } : {}) },
  }
}

export default async function StorePage({ params }: { params: Promise<{ slug: string }> }) {
  const store = await storeBySlug((await params).slug)
  if (!store) notFound()
  const products = await storeProducts(store.id)
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(store.slug))?.value)
  const onSale = (p: (typeof products)[number]) => !!p.sale_cents && p.sale_cents < p.price_cents && p.kind !== "membership"
  const toItem = (p: (typeof products)[number]): Item => ({ id: p.id, kind: p.kind, title: p.title, description: p.description, price: p.access === "free" ? "Free" : p.access === "donation" ? "By donation" : usd(onSale(p) ? p.sale_cents! : p.price_cents), was: onSale(p) && (p.access === "paid" || !p.access) ? usd(p.price_cents) : null, cents: p.access === "paid" || !p.access ? (onSale(p) ? p.sale_cents! : p.price_cents) : 0, image: p.image_url, external_url: p.external_url, access: p.access ?? "paid", ...(p.kind === "membership" ? { every: BILLING[billingOf(p)].short } : {}), ...(p.stock != null || (p.variants?.length ?? 0) > 0 ? { ship: true } : {}) })
  const membership = products.find((p) => p.kind === "membership")
  // What Google and AI tools read behind the page: the business, where it is, and what it offers. Customers never see it.
  const offers = [...(await servicesOf(store.id).catch(() => [])).map((v) => ({ name: v.name, price: v.price_cents, kind: "Service" as const })), ...products.filter((p) => p.active && p.kind !== "external").map((p) => ({ name: p.title, price: p.price_cents, kind: "Product" as const }))]
  const ld = <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessData(store.name, `https://www.marvberry.com/store/${store.slug}`, seoOf(store.seo), seoOf(store.seo).share || store.banner_url || store.logo_url, offers)).replace(/</g, "\\u003c") }} />
  // Built in Design Studio and switched on by the owner: that page is the store's front page.
  if (store.page?.template === "studio") {
    const shown = products.filter((p) => p.active && p.kind !== "membership").map((p) => ({ id: p.id, title: p.title, image: p.image_url, price: toItem(p).price }))
    const { services: bookable, mins } = await import("@/lib/booking")
    const { storeParts } = await import("@/lib/store")
    const svcs = (await bookable(store.id)).map((v) => ({ id: v.id, name: v.name, category: v.category, time: mins(v.minutes), price: usd(v.price_cents), deposit: v.deposit_cents > 0 && v.deposit_cents < v.price_cents ? usd(v.deposit_cents) : null, desc: v.description, photo: v.image_url }))
    return <>{ld}<StudioView studio={readStudio(store.page, store.name)} slug={store.slug} name={store.name} logo={store.logo_url} products={shown} services={svcs} parts={storeParts(store.page)} /></>
  }
  return (
    <div className="st">
      {ld}
      <StoreFront
        store={{ slug: store.slug, name: store.name, intro: store.intro, logo: store.logo_url, banner: store.banner_url, heroTitle: store.hero_title ?? null, heroSubtitle: store.hero_subtitle ?? null, quote: store.quote ?? null, quoteBy: store.quote_by ?? null, email: store.contact_email, front: store.hero_front_url ?? null, tagline: store.hero_tagline ?? null }}
        items={products.filter((p) => p.kind !== "membership").map(toItem)}
        membership={membership ? toItem(membership) : null}
        membershipIntro={store.membership_intro}
        gift={!!store.allow_gift}
        page={pageText(store.page)}
        tax={!!store.collect_tax}
        ready={!!store.stripe_account_id}
        signedIn={!!me && me.s === store.slug}
        membersPhoto={(store.slug === "dorraine-ministry" ? pageText(store.page).royal_photo : null) || store.banner_url}
      />
      <style>{STORE_CSS}</style>
    </div>
  )
}
