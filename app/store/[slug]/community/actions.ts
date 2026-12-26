"use server"

import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { storeBySlug } from "@/lib/store"
import { whoIs, canPost } from "./data"

const db = () => createAdminClient()
async function ctx(slug: string) {
  const store = await storeBySlug(slug)
  if (!store) throw new Error("No store")
  const who = await whoIs(store)
  if (!who) throw new Error("Not signed in")
  return { store, who }
}

// A place to put a photo or video before posting: the browser sends the file straight to storage.
export async function mediaUploadUrl(slug: string, filename: string, type: string) {
  const { store, who } = await ctx(slug)
  if (!canPost(store, who)) return null
  if (!/^(image|video)\//.test(type)) return null
  const ext = (filename.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5)
  const path = `${store.id}/community/${crypto.randomUUID()}.${ext}`
  const { data } = await db().storage.from("store-images").createSignedUploadUrl(path)
  if (!data) return null
  return { path, token: data.token, url: data.signedUrl, publicUrl: db().storage.from("store-images").getPublicUrl(path).data.publicUrl }
}

export async function createPost(slug: string, caption: string, media: { url: string; type: "image" | "video" }[], look = "luxe") {
  const { store, who } = await ctx(slug)
  if (!canPost(store, who)) return { ok: false }
  const clean = media.filter((m) => typeof m.url === "string" && m.url.includes("/store-images/")).slice(0, 10)
  if (!clean.length && !caption.trim()) return { ok: false }
  const row = { store_id: store.id, author_email: who.email, caption: caption.trim().slice(0, 2200) || null, media: clean }
  // Members pick one of the same looks; the owner's brand colours stay hers.
  const lk = /^(moments|statement|luxe|silence|magazine|notebook)$/.test(look) ? look : "luxe"
  const { error } = await db().from("store_posts").insert({ ...row, look: lk })
  if (error) await db().from("store_posts").insert(row)
  revalidatePath(`/store/${slug}/community`)
  return { ok: true }
}

export async function toggleLike(slug: string, postId: string, on: boolean) {
  const { who } = await ctx(slug)
  if (on) await db().from("store_post_likes").upsert({ post_id: postId, email: who.email })
  else await db().from("store_post_likes").delete().eq("post_id", postId).eq("email", who.email)
}

export async function toggleSave(slug: string, postId: string, on: boolean) {
  const { who } = await ctx(slug)
  if (on) await db().from("store_post_saves").upsert({ post_id: postId, email: who.email })
  else await db().from("store_post_saves").delete().eq("post_id", postId).eq("email", who.email)
}

export async function addComment(slug: string, postId: string, body: string) {
  const { store, who } = await ctx(slug)
  const { community } = await import("@/lib/community")
  if (!community(store.community, store.name).comments && !who.isOwner) return
  const text = body.trim().slice(0, 1000)
  if (!text) return
  await db().from("store_post_comments").insert({ post_id: postId, email: who.email, body: text })
  revalidatePath(`/store/${slug}/community`)
}

// "I'm coming" to an event, or not.
export async function rsvp(slug: string, sessionId: string, on: boolean) {
  const { store, who } = await ctx(slug)
  const { data } = await db().from("store_sessions").select("id").eq("id", sessionId).eq("store_id", store.id).maybeSingle()
  if (!data) return
  if (on) await db().from("store_rsvps").upsert({ session_id: sessionId, email: who.email })
  else await db().from("store_rsvps").delete().eq("session_id", sessionId).eq("email", who.email)
  revalidatePath(`/store/${slug}/community`)
}

export async function deletePost(slug: string, postId: string) {
  const { store, who } = await ctx(slug)
  const q = db().from("store_posts").delete().eq("id", postId).eq("store_id", store.id)
  await (who.isOwner ? q : q.eq("author_email", who.email))
  revalidatePath(`/store/${slug}/community`)
}
