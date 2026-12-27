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
import { groupsOf, myGroupStatus } from "@/lib/groups"
import JoinGroup from "./join-group"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Community", robots: { index: false } }

export default async function Community({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ g?: string }> }) {
  const { slug } = await params
  const g = (await searchParams).g ?? null
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const who = await whoIs(store)
  if (!who) redirect(`/store/${slug}/members`)
  // Her groups: every member sees the list. A group's posts show only to the people she's let in.
  const groups = await groupsOf(store.id)
  const group = g ? groups.find((x) => x.id === g) ?? null : null
  if (g && !group) redirect(`/store/${slug}/community`)
  const status = group && !who.isOwner ? (await myGroupStatus([group.id], who.email))[group.id] ?? null : null
  const inside = !group || who.isOwner || status === "in"
  const shell = { slug, name: store.name, logo: store.logo_url, on: "community" as const, member: true, who: who.name, groups: groups.map((x) => ({ id: x.id, name: x.name })), group: group?.id ?? null }
  if (group && !inside) return (
    <MemberShell {...shell}>
      <div style={{ maxWidth: 560, padding: "8vh 0" }}>
        <p className="k">{group.access === "open" ? "Open group" : "Group by request"}</p>
        <h1 className="serif" style={{ fontSize: 48, lineHeight: 1.05, margin: "14px 0 0" }}>{group.name}</h1>
        {group.about && <p className="serif" style={{ fontSize: 21, lineHeight: 1.45, margin: "18px 0 0" }}>{group.about}</p>}
        <JoinGroup slug={slug} id={group.id} open={group.access === "open"} pending={status === "pending"} />
      </div>
    </MemberShell>
  )
  const [posts, sessions] = await Promise.all([feed(store, who, undefined, group?.id ?? null), storeSessions(store.id)])
  const upcoming = sessions
    .filter((s) => s.starts_at && new Date(s.starts_at).getTime() > Date.now() - 2 * 3600000)
    .slice(0, 4)
  const { data: mine } = upcoming.length ? await createAdminClient().from("store_rsvps").select("session_id").eq("email", who.email).in("session_id", upcoming.map((u) => u.id)) : { data: [] }
  const events = upcoming.map((s) => ({ id: s.id, title: s.title, when: formatInTimeZone(new Date(s.starts_at!), "America/New_York", "MMM d · h:mm a") + (s.place ? ` · ${s.place}` : ""), url: s.zoom_url ?? null, going: (mine ?? []).some((r) => r.session_id === s.id) }))
  const c = community(store.community, store.name)
  return (
    <MemberShell {...shell}>
      <Feed slug={slug} group={group?.id ?? null} posts={posts} me={who} canPost={group ? true : canPost(store, who)} live={liveNow(store)} liveName={store.name.split(/\s+/)[0]} upcoming={events} circle={group ? group.name : c.name} welcome={group ? group.about ?? "" : c.welcome} comments={c.comments || who.isOwner} />
    </MemberShell>
  )
}
