// A store's community: one quiet feed for her members, laid out the way people already know.
import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/im-fell-english/400.css"
import "@fontsource/pinyon-script/400.css"
import "@fontsource/jost/400.css"
import { storeBySlug, liveNow } from "@/lib/store"
import { STORE_CSS } from "../../styles"
import { whoIs, canPost, feed } from "./data"
import Feed from "./feed"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Community", robots: { index: false } }

export default async function Community({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const who = await whoIs(store)
  if (!who) redirect(`/store/${slug}/members`)
  const posts = await feed(store, who)
  return (
    <div className="st app">
      <header className="top solid">
        <nav className="l"><a className="ic" href={`/store/${slug}/members`} aria-label="Back to the members' area"><svg width="24" height="14" viewBox="0 0 24 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M23 7H2M8 1 2 7l6 6" /></svg></a></nav>
        <a className="logo" href={`/store/${slug}`}><span>{store.name.split(/\s+/)[0]}</span><small>Community</small></a>
        <nav className="r" />
      </header>
      <Feed slug={slug} storeName={store.name} posts={posts} me={who} canPost={canPost(store, who)} live={liveNow(store)} />
      <style>{STORE_CSS}</style>
    </div>
  )
}
