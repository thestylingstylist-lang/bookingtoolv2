// One product, on its own quiet page.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cookies } from "next/headers"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import { storeBySlug, storeProducts, readToken, memberCookie } from "@/lib/store"
import { toItem } from "../../items"
import ShopUI from "../shop-ui"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string; id: string }> }): Promise<Metadata> {
  const { slug, id } = await params
  const store = await storeBySlug(slug)
  const p = store ? (await storeProducts(store.id)).find((x) => x.id === id) : null
  return { title: { absolute: p && store ? `${p.title} · ${store.name}` : "Shop" }, description: p?.description?.slice(0, 160) ?? undefined }
}

export default async function Product({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const products = await storeProducts(store.id)
  if (!products.some((p) => p.id === id)) notFound()
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(store.slug))?.value)
  return <ShopUI slug={store.slug} name={store.name} logo={store.logo_url} items={products.map(toItem)} gift={!!store.allow_gift} tax={!!store.collect_tax} ready={!!store.stripe_account_id} signedIn={!!me && me.s === store.slug} fullPage={store.page?.checkout === "page"} productId={id} />
}
