import "server-only"
import { cookies } from "next/headers"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/admin"
import { memberCookie, readToken, OWNER_COOKIE, ownerFromCookie, ownedBy, storeMembers, type Store } from "@/lib/store"

export type Who = { email: string; name: string; isOwner: boolean; role: string | null; tags: string[] }
export type Post = {
  id: string; author: { email: string; name: string; isOwner: boolean; role: string | null; tags: string[] }
  caption: string | null; look?: string | null; media: { url: string; type: "image" | "video" }[]; created_at: string; pinned?: boolean
  likes: number; liked: boolean; saved: boolean; comments: { id: string; name: string; body: string }[]; commentCount: number
}

const db = () => createAdminClient()
const nice = (email: string) => email.split("@")[0].replace(/[._-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())

// Who is looking: the shop owner, or a member with a running membership. Anyone else is turned away.
export async function whoIs(store: Store): Promise<Who | null> {
  const jar = await cookies()
  const owner = ownerFromCookie(jar.get(OWNER_COOKIE)?.value)
  if (owner?.st === store.id && (store.owner_email ?? "").toLowerCase() === owner.e) return { email: owner.e, name: store.name, isOwner: true, role: "Host", tags: [] }
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (user && isAdminEmail(user.email)) return { email: (store.owner_email ?? user.email ?? "").toLowerCase(), name: store.name, isOwner: true, role: "Host", tags: [] }
  const me = readToken<{ s: string; e: string; x: number }>(jar.get(memberCookie(store.slug))?.value ?? null)
  if (!me || me.s !== store.slug) return null
  // The owner signing in on her own store's page, with her own email, is the host: no membership needed.
  if ((store.owner_email ?? "").toLowerCase() === me.e.toLowerCase()) return { email: me.e.toLowerCase(), name: store.name, isOwner: true, role: "Host", tags: [] }
  const owned = await ownedBy(store, me.e)
  if (!owned.member) return null
  const { data } = await db().from("store_members").select("name, role, tags").eq("store_id", store.id).eq("email", me.e).maybeSingle()
  return { email: me.e, name: data?.name || nice(me.e), isOwner: false, role: data?.role ?? null, tags: data?.tags ?? [] }
}

export function canPost(store: Store & { who_can_post?: string | null }, who: Who) {
  const rule = store.who_can_post ?? "owner"
  return who.isOwner || who.role === "Host" || rule === "everyone" || (rule === "roles" && !!who.role)
}

export async function feed(store: Store, who: Who, since?: string, group: string | null = null): Promise<Post[]> {
  // Only what's out: not drafts, not hidden, and scheduled posts once their time has come. Pinned first.
  // The main feed has no group; a group's feed has only its own posts.
  const now = new Date().toISOString()
  const base = () => { let q = db().from("store_posts").select("*").eq("store_id", store.id).eq("draft", false).eq("hidden", false)
    .or(`publish_at.is.null,publish_at.lte.${now}`).order("created_at", { ascending: false }).limit(60)
    if (since) q = q.gt("created_at", since)
    return q }
  let { data: posts, error } = await (group ? base().eq("group_id", group) : base().is("group_id", null))
  // Before groups exist in the database, the main feed is everything, as before.
  if (error && group) return []
  if (error) ({ data: posts, error } = await base())
  if (error) {
    // Before the planner's columns exist, everything posted shows as before.
    let old = db().from("store_posts").select("*").eq("store_id", store.id).order("created_at", { ascending: false }).limit(40)
    if (since) old = old.gt("created_at", since)
    posts = (await old).data
  }
  const at = (p: { publish_at?: string | null; created_at: string }) => new Date(p.publish_at ?? p.created_at).getTime()
  posts = (posts ?? []).sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || at(b) - at(a)).slice(0, 40)
  if (!posts?.length) return []
  const ids = posts.map((p) => p.id)
  const [likes, saves, comments, members] = await Promise.all([
    db().from("store_post_likes").select("post_id, email").in("post_id", ids),
    db().from("store_post_saves").select("post_id").in("post_id", ids).eq("email", who.email),
    db().from("store_post_comments").select("id, post_id, email, body, created_at").in("post_id", ids).order("created_at", { ascending: true }),
    storeMembers(store.id),
  ])
  const byEmail = new Map(members.map((m) => [m.email.toLowerCase(), m]))
  const ownerEmail = (store.owner_email ?? "").toLowerCase()
  const author = (email: string) => {
    if (email === ownerEmail) return { email, name: store.name, isOwner: true, role: "Host", tags: [] as string[] }
    const m = byEmail.get(email)
    return { email, name: m?.name || nice(email), isOwner: false, role: m?.role ?? null, tags: m?.tags ?? [] }
  }
  return posts.map((p) => {
    const l = (likes.data ?? []).filter((x) => x.post_id === p.id)
    const c = (comments.data ?? []).filter((x) => x.post_id === p.id)
    return {
      id: p.id, author: author(p.author_email), caption: p.caption, look: p.look ?? null, media: p.media ?? [], created_at: p.publish_at ?? p.created_at, pinned: !!p.pinned,
      likes: l.length, liked: l.some((x) => x.email === who.email), saved: (saves.data ?? []).some((x) => x.post_id === p.id),
      comments: c.slice(-3).map((x) => ({ id: x.id, name: author(x.email).name, body: x.body })), commentCount: c.length,
    }
  })
}
