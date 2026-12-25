// The shop: everything she sells on one calm page. Her home page tells the story; "Shop" brings people here.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cookies } from "next/headers"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import { storeBySlug, storeProducts, readToken, memberCookie } from "@/lib/store"
import { toItem } from "../items"
import ShopUI from "./shop-ui"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const store = await storeBySlug((await params).slug)
  return { title: { absolute: store ? `Shop · ${store.name}` : "Shop" } }
}

export default async function Shop({ params }: { params: Promise<{ slug: string }> }) {
  const store = await storeBySlug((await params).slug)
  if (!store) notFound()
  const products = await storeProducts(store.id)
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(store.slug))?.value)
  return <ShopUI slug={store.slug} name={store.name} logo={store.logo_url} items={products.map(toItem)} gift={!!store.allow_gift} tax={!!store.collect_tax} ready={!!store.stripe_account_id} signedIn={!!me && me.s === store.slug} fullPage={store.page?.checkout === "page"} />
}
