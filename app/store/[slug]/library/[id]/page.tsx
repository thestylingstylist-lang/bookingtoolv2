// A download, delivered: the cover, the seller's note, what the file is, and one button to get it.
// Made to feel like opening something you bought, not like a link in a list.
import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { cookies } from "next/headers"
import LibraryView from "./view"
import { storeBySlug, storeProducts, readToken, memberCookie, ownedBy, fileInfo } from "@/lib/store"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Your download", robots: { index: false } }

export default async function Library({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(slug))?.value)
  if (!me || me.s !== slug) redirect(`/store/${slug}/members`)
  const p = (await storeProducts(store.id, true)).find((x) => x.id === id && x.kind === "digital")
  if (!p) redirect(`/store/${slug}/members?library=1`)
  const owned = await ownedBy(store, me.e)
  if (!owned.productIds.has(p.id)) redirect(`/store/${slug}#journals`)
  const info = p.file_path ? await fileInfo(p.file_path) : null
  const readable = !!p.file_path && /\.(pdf|png|jpe?g|webp|mp3|m4a|mp4|mov)$/i.test(p.file_path)
  const note = store.emails?.thanks?.trim()
  const base = `/store/${slug}`

  return <LibraryView base={base} storeName={store.name} logo={store.logo_url ?? null} p={p} info={info} readable={readable} note={note} email={me.e} />
}
