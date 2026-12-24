// A store's community: the flow people know from social media, made calmer. Tall rounded posts, no counts.
import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { formatInTimeZone } from "date-fns-tz"
import { storeBySlug, liveNow, storeSessions } from "@/lib/store"
import { whoIs, canPost, feed } from "./data"
import { community } from "@/lib/community"
import { createAdminClient } from "@/lib/supabase/admin"
import Feed from "./feed"
import MemberShell from "../members/shell"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Community", robots: { index: false } }

export default async function Community({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const who = await whoIs(store)
  if (!who) redirect(`/store/${slug}/members`)
  const [posts, sessions] = await Promise.all([feed(store, who), storeSessions(store.id)])
  const upcoming = sessions
    .filter((s) => s.starts_at && new Date(s.starts_at).getTime() > Date.now() - 2 * 3600000)
    .slice(0, 4)
  const { data: mine } = upcoming.length ? await createAdminClient().from("store_rsvps").select("session_id").eq("email", who.email).in("session_id", upcoming.map((u) => u.id)) : { data: [] }
  const events = upcoming.map((s) => ({ id: s.id, title: s.title, when: formatInTimeZone(new Date(s.starts_at!), "America/New_York", "MMM d · h:mm a") + (s.place ? ` · ${s.place}` : ""), url: s.zoom_url ?? null, going: (mine ?? []).some((r) => r.session_id === s.id) }))
  const c = community(store.community, store.name)
  return (
    <MemberShell slug={slug} name={store.name} logo={store.logo_url} on="community" member who={who.name}>
      <Feed slug={slug} posts={posts} me={who} canPost={canPost(store, who)} live={liveNow(store)} liveName={store.name.split(/\s+/)[0]} upcoming={events} circle={c.name} welcome={c.welcome} comments={c.comments || who.isOwner} />
    </MemberShell>
  )
}
