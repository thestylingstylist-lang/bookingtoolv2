"use server"

// Her Community back office: planning posts, events, the community's emails and settings.
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { ownerStore } from "../owner"
import { sendEmail } from "@/lib/email"
import type { CommunityConfig, CommunityEmailKey } from "@/lib/community"

const db = () => createAdminClient()
const S = (f: FormData, k: string) => String(f.get(k) ?? "").trim()
const TZ = "America/New_York"
function done(slug: string) {
  revalidatePath("/shop/manage", "layout")
  revalidatePath(`/store/${slug}/community`)
  revalidatePath(`/store/${slug}/members`)
}
async function at(date: string, time: string) {
  if (!date) return null
  const { fromZonedTime } = await import("date-fns-tz")
  return fromZonedTime(`${date}T${time || "09:00"}:00`, TZ).toISOString()
}

// Write, schedule, or save a post as a draft. Photos are uploaded from the browser first.
export async function planPost(form: FormData): Promise<{ ok: boolean; error?: string }> {
  const store = await ownerStore()
  const id = S(form, "id") || null
  const caption = S(form, "caption").slice(0, 2200) || null
  let media: { url: string; type: "image" | "video" }[] = []
  try { media = (JSON.parse(S(form, "media") || "[]") as typeof media).filter((m) => typeof m.url === "string" && m.url.includes("/store-images/")).slice(0, 10) } catch {}
  if (!caption && !media.length) return { ok: false, error: "Add a photo or a few words first." }
  const when = S(form, "when")
  const publish_at = when === "schedule" ? await at(S(form, "date"), S(form, "time")) : when === "now" ? new Date().toISOString() : null
  if (when === "schedule" && !publish_at) return { ok: false, error: "Pick a date for it to go out." }
  const row = { store_id: store.id, author_email: (store.owner_email ?? "").toLowerCase(), caption, media, publish_at, draft: when === "draft", pinned: form.get("pinned") === "on" }
  // A look, and maybe one of her brand colours behind it: "luxe" or "luxe:#E8DFD2".
  const look = /^(moments|statement|luxe|silence|magazine|notebook)(:#[0-9a-f]{6})?$/i.test(S(form, "look")) ? S(form, "look") : "luxe"
  const put = (r: Record<string, unknown>) => (id ? db().from("store_posts").update(r).eq("id", id).eq("store_id", store.id) : db().from("store_posts").insert(r))
  let { error } = await put({ ...row, look })
  // Before the "look" column exists, save the rest.
  if (error) error = (await put(row)).error
  if (error) { console.error("[plan post]", error); return { ok: false, error: "That didn't save. If this is the first time, the community setup in Supabase may still need running." } }
  done(store.slug)
  return { ok: true }
}

// Dragging a post to another day keeps its time of day.
export async function movePost(id: string, day: string) {
  const store = await ownerStore()
  const { data } = await db().from("store_posts").select("publish_at, created_at").eq("id", id).eq("store_id", store.id).maybeSingle()
  if (!data) return
  const { formatInTimeZone } = await import("date-fns-tz")
  const time = formatInTimeZone(new Date(data.publish_at ?? data.created_at), TZ, "HH:mm")
  await db().from("store_posts").update({ publish_at: await at(day, time), draft: false }).eq("id", id).eq("store_id", store.id)
  done(store.slug)
}

// Dropping one post onto another in the grid swaps when they go out.
export async function swapPosts(a: string, b: string) {
  const store = await ownerStore()
  const { data } = await db().from("store_posts").select("id, publish_at, created_at").in("id", [a, b]).eq("store_id", store.id)
  if (!data || data.length !== 2) return
  const [x, y] = data
  const tx = x.publish_at ?? x.created_at, ty = y.publish_at ?? y.created_at
  await db().from("store_posts").update({ publish_at: ty }).eq("id", x.id)
  await db().from("store_posts").update({ publish_at: tx }).eq("id", y.id)
  done(store.slug)
}

export async function flagPost(id: string, field: "pinned" | "hidden", on: boolean) {
  const store = await ownerStore()
  await db().from("store_posts").update({ [field]: on }).eq("id", id).eq("store_id", store.id)
  done(store.slug)
}

export async function removePost(id: string) {
  const store = await ownerStore()
  await db().from("store_posts").delete().eq("id", id).eq("store_id", store.id)
  done(store.slug)
}

// Events: lives on Zoom and gatherings in person. Members tap "I'm coming".
export async function saveEvent(form: FormData) {
  const store = await ownerStore()
  // A new event is always added, never written over another one.
  const id = S(form, "mode") === "edit" ? S(form, "id") || null : null
  const online = S(form, "kind") !== "place"
  const row = {
    store_id: store.id,
    title: S(form, "title") || "Gathering",
    starts_at: await at(S(form, "date"), S(form, "time") || "19:00"),
    zoom_url: online ? S(form, "zoom_url") || null : null,
    place: online ? null : S(form, "place") || null,
    details: S(form, "details") || null,
    recording_url: S(form, "recording_url") || null,
  }
  let { error } = id ? await db().from("store_sessions").update(row).eq("id", id).eq("store_id", store.id) : await db().from("store_sessions").insert(row)
  if (error) {
    // Before the "place" column exists, save the rest.
    const { place: _p, ...rest } = row
    void _p
    error = (id ? await db().from("store_sessions").update(rest).eq("id", id).eq("store_id", store.id) : await db().from("store_sessions").insert(rest)).error
  }
  if (error) console.error("[save event]", error)
  done(store.slug)
  // Close the form, so the next "New event" starts empty.
  redirect("/shop/manage/community/events")
}

export async function removeEvent(id: string) {
  const store = await ownerStore()
  await db().from("store_sessions").delete().eq("id", id).eq("store_id", store.id)
  done(store.slug)
}

// Settings and emails share one place on the store.
async function patchCommunity(fn: (c: CommunityConfig) => CommunityConfig) {
  const store = await ownerStore()
  const { data } = await db().from("stores").select("community").eq("id", store.id).maybeSingle()
  const next = fn(((data?.community as CommunityConfig | null) ?? {}))
  const { error } = await db().from("stores").update({ community: next }).eq("id", store.id)
  if (error) console.error("[community settings]", error)
  done(store.slug)
  return store
}

export async function saveCommunityEmail(key: CommunityEmailKey, form: FormData) {
  await patchCommunity((c) => ({ ...c, emails: { ...(c.emails ?? {}), [key]: { on: form.get("on") === "on", subject: S(form, "subject"), text: String(form.get("text") ?? "").trim() } } }))
}

export async function toggleCommunityEmail(key: CommunityEmailKey, on: boolean) {
  await patchCommunity((c) => ({ ...c, emails: { ...(c.emails ?? {}), [key]: { ...(c.emails?.[key] ?? {}), on } } }))
}

export async function saveCommunitySettings(form: FormData) {
  const store = await ownerStore()
  let cover: string | undefined
  const file = form.get("cover_file") as File | null
  if (file && file.size > 0 && file.type.startsWith("image/")) {
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5)
    const path = `${store.id}/community/cover-${crypto.randomUUID()}.${ext}`
    const up = await db().storage.from("store-images").upload(path, file, { contentType: file.type })
    if (!up.error) cover = db().storage.from("store-images").getPublicUrl(path).data.publicUrl
  }
  await patchCommunity((c) => ({ ...c, name: S(form, "name"), welcome: S(form, "welcome"), comments: form.get("comments") === "on", ...(cover ? { cover } : {}) }))
  const who = S(form, "who_can_post") === "everyone" ? "everyone" : "owner"
  await db().from("stores").update({ who_can_post: who, allow_gift: form.get("allow_gift") === "on", live_url: S(form, "live_url") || null }).eq("id", store.id)
  done(store.slug)
}

export async function setLive(on: boolean) {
  const store = await ownerStore()
  if (on && !/^https:\/\//.test(store.live_url ?? "")) return
  await db().from("stores").update({ live_since: on ? new Date().toISOString() : null }).eq("id", store.id)
  done(store.slug)
}

// A member's role and tags, shown under their name in the community.
export async function setMember(email: string, form: FormData) {
  const store = await ownerStore()
  const tags = S(form, "tags").split(",").map((t) => t.trim()).filter(Boolean).slice(0, 6)
  await db().from("store_members").upsert({ store_id: store.id, email: email.toLowerCase(), role: S(form, "role") || null, tags }, { onConflict: "store_id,email" })
  done(store.slug)
}

// Groups: she names them, says open or by request, and lets people in.
export async function saveGroup(form: FormData) {
  const store = await ownerStore()
  const id = S(form, "id") || null
  const row = { store_id: store.id, name: S(form, "name").slice(0, 60), about: S(form, "about").slice(0, 400) || null, access: S(form, "access") === "open" ? "open" : "request" }
  if (!row.name) return
  const { error } = id ? await db().from("store_groups").update(row).eq("id", id).eq("store_id", store.id) : await db().from("store_groups").insert(row)
  if (error) console.error("[save group]", error)
  revalidatePath("/shop/manage/community/groups")
  revalidatePath(`/store/${store.slug}/community`)
  redirect("/shop/manage/community/groups")
}
export async function removeGroup(form: FormData) {
  const store = await ownerStore()
  await db().from("store_groups").delete().eq("id", S(form, "id")).eq("store_id", store.id)
  revalidatePath("/shop/manage/community/groups")
  revalidatePath(`/store/${store.slug}/community`)
}
export async function answerGroup(form: FormData) {
  const store = await ownerStore()
  const gid = S(form, "group"), email = S(form, "email").toLowerCase(), say = S(form, "say")
  const { data: g } = await db().from("store_groups").select("id, name").eq("id", gid).eq("store_id", store.id).maybeSingle()
  if (!g || !email) return
  if (say === "yes") {
    await db().from("store_group_members").update({ status: "in" }).eq("group_id", g.id).eq("email", email)
    await sendEmail({ to: email, subject: `You're in: ${g.name}`, html: `<p>You're in <strong>${g.name.replace(/[<>&]/g, "")}</strong> at ${store.name.replace(/[<>&]/g, "")}.</p><p><a href="https://www.marvberry.com/store/${store.slug}/community?g=${g.id}">Go to the group</a></p>`, text: `You're in ${g.name} at ${store.name}.\n\nhttps://www.marvberry.com/store/${store.slug}/community?g=${g.id}`, fromName: store.name }).catch(() => null)
  } else await db().from("store_group_members").delete().eq("group_id", g.id).eq("email", email)
  revalidatePath("/shop/manage/community/groups")
}
