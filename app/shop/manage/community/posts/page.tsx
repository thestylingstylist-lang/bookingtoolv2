// Community › Posts: her content planner. A grid of how the feed will look, a calendar, and drafts.
import { formatInTimeZone } from "date-fns-tz"
import { createAdminClient } from "@/lib/supabase/admin"
import { storeSessions } from "@/lib/store"
import { community } from "@/lib/community"
import { ownerStore } from "../../owner"
import Frame from "../../frame"
import { communityTabs } from "../../tabs"
import Planner, { type PlanPost } from "./planner"

export default async function Page() {
  const store = await ownerStore()
  const { data } = await createAdminClient().from("store_posts").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).limit(300)
  const owner = (store.owner_email ?? "").toLowerCase()
  const posts: PlanPost[] = (data ?? []).map((p) => ({
    id: p.id, caption: p.caption, look: p.look ?? null, media: p.media ?? [], at: p.publish_at ?? p.created_at,
    draft: !!p.draft, hidden: !!p.hidden, pinned: !!p.pinned, mine: p.author_email === owner, author: p.author_email === owner ? store.name : p.author_email.split("@")[0],
  }))
  const events = (await storeSessions(store.id)).filter((s) => s.starts_at).map((s) => ({ id: s.id, title: s.title, day: formatInTimeZone(new Date(s.starts_at!), "America/New_York", "yyyy-MM-dd"), time: formatInTimeZone(new Date(s.starts_at!), "America/New_York", "h:mm a") }))
  const c = community(store.community, store.name)
  return (
    <Frame kicker="Community" title="Posts" tabs={communityTabs("Posts")}>
      <Planner slug={store.slug} name={store.name} circle={c.name} posts={posts} events={events} />
    </Frame>
  )
}
