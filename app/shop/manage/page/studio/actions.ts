"use server"

import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { cleanStudio } from "@/lib/studio"
import { ownerStore } from "../../owner"

// Save the Design Studio page. "live" decides whether customers see it as the store's front page.
export async function saveStudio(json: string, live: boolean): Promise<{ ok: boolean; error?: string }> {
  const store = await ownerStore()
  let parsed: unknown
  try { parsed = JSON.parse(json) } catch { return { ok: false, error: "That didn't save. Please try again." } }
  const studio = cleanStudio(parsed, store.name)
  const admin = createAdminClient()
  const { data } = await admin.from("stores").select("page").eq("id", store.id).maybeSingle()
  const page: Record<string, string> = { ...((data?.page as Record<string, string> | null) ?? {}) }
  page.studio = JSON.stringify(studio)
  if (live) page.template = "studio"
  else delete page.template
  const { error } = await admin.from("stores").update({ page }).eq("id", store.id)
  if (error) { console.error("[studio save]", error.message); return { ok: false, error: "That didn't save. Please try again." } }
  revalidatePath(`/store/${store.slug}`)
  revalidatePath("/shop/manage/page/studio")
  return { ok: true }
}

// A photo they picked in the editor, stored with the store's other images.
export async function uploadStudioPhoto(form: FormData): Promise<{ url?: string; error?: string }> {
  const store = await ownerStore()
  const file = form.get("file") as File | null
  if (!file || !file.size) return { error: "Pick a photo first." }
  if (!/^image\//.test(file.type)) return { error: "That isn't a photo." }
  if (file.size > 6 * 1024 * 1024) return { error: "That photo is too big. Please use one under 6 MB." }
  const admin = createAdminClient()
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg"
  const path = `${store.id}/studio-${crypto.randomUUID()}.${ext}`
  const { error } = await admin.storage.from("store-images").upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type })
  if (error) return { error: "That photo didn't upload. Please try again." }
  return { url: admin.storage.from("store-images").getPublicUrl(path).data.publicUrl }
}

// A video is too big to send through the page, so the browser sends it straight to storage.
export async function studioVideoUrl(filename: string, type: string): Promise<{ url?: string; publicUrl?: string; error?: string }> {
  const store = await ownerStore()
  if (!/^video\//.test(type)) return { error: "That isn't a video." }
  const ext = (filename.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "mp4"
  const admin = createAdminClient()
  const path = `${store.id}/studio-${crypto.randomUUID()}.${ext}`
  const { data } = await admin.storage.from("store-images").createSignedUploadUrl(path)
  if (!data) return { error: "That video didn't upload. Please try again." }
  return { url: data.signedUrl, publicUrl: admin.storage.from("store-images").getPublicUrl(path).data.publicUrl }
}

// The business name on the site (menu and footer). It's the store's name everywhere, so it changes everywhere.
export async function saveBusinessName(name: string): Promise<{ ok: boolean; error?: string }> {
  const store = await ownerStore()
  const clean = name.replace(/\s+/g, " ").trim().slice(0, 80)
  if (!clean) return { ok: false, error: "Add your business name." }
  const { error } = await createAdminClient().from("stores").update({ name: clean }).eq("id", store.id)
  if (error) return { ok: false, error: "That didn't save. Please try again." }
  revalidatePath(`/store/${store.slug}`)
  revalidatePath("/shop/manage", "layout")
  return { ok: true }
}
