"use server"
// The team's Design Studio: make templates, edit them, and choose which ones owners see in the gallery.
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { isAdminEmail } from "@/lib/admin"
import { cleanStudio, newSection } from "@/lib/studio"
import { BUILT_IN, savedTemplates, KINDS } from "@/lib/templates"

async function team() {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) redirect("/team")
}
const db = () => createAdminClient()
const S = (f: FormData, k: string) => String(f.get(k) ?? "").trim()
const fresh = () => { revalidatePath("/admin/studio"); revalidatePath("/shop/manage/page") }

export async function newTemplate(form: FormData) {
  await team()
  const name = S(form, "name").slice(0, 60) || "New template"
  const kind = KINDS.some(([k]) => k === S(form, "kind")) ? S(form, "kind") : "beauty"
  const from = S(form, "from")
  // Start from a template that's already there, or from a simple page to build on.
  const base = from ? [...BUILT_IN, ...(await savedTemplates(true))].find((t) => t.id === from)?.studio : null
  const studio = base ?? { vibe: "editorial" as const, sections: (["hero", "words", "services", "split", "closing"] as const).map((t) => newSection(t, "{name}")) }
  const { data, error } = await db().from("studio_templates").insert({ name, kind, studio, published: false }).select("id").single()
  if (error || !data) redirect("/admin/studio?e=1")
  fresh()
  redirect(`/design-lab/${data.id}`)
}

export async function saveTemplateStudio(id: string, json: string, published: boolean): Promise<{ ok: boolean; error?: string }> {
  await team()
  let parsed: unknown
  try { parsed = JSON.parse(json) } catch { return { ok: false, error: "That didn't save." } }
  const studio = cleanStudio(parsed, "{name}")
  const { error } = await db().from("studio_templates").update({ studio, published, updated_at: new Date().toISOString() }).eq("id", id)
  if (error) return { ok: false, error: "That didn't save." }
  fresh()
  return { ok: true }
}

export async function uploadTeamPhoto(form: FormData): Promise<{ url?: string; error?: string }> {
  await team()
  const file = form.get("file") as File | null
  if (!file || !file.size || !/^image\//.test(file.type)) return { error: "Pick a photo first." }
  if (file.size > 8 * 1024 * 1024) return { error: "Please use a photo under 8 MB." }
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "jpg"
  const path = `templates/${crypto.randomUUID()}.${ext}`
  const { error } = await db().storage.from("store-images").upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type })
  if (error) return { error: "That photo didn't upload." }
  return { url: db().storage.from("store-images").getPublicUrl(path).data.publicUrl }
}

export async function setTemplate(form: FormData) {
  await team()
  const id = S(form, "id")
  const what = S(form, "do")
  if (what === "delete") await db().from("studio_templates").delete().eq("id", id)
  else if (what === "show" || what === "hide") await db().from("studio_templates").update({ published: what === "show" }).eq("id", id)
  else if (what === "rename") {
    const kind = S(form, "kind")
    await db().from("studio_templates").update({ name: S(form, "name").slice(0, 60) || "Template", ...(KINDS.some(([k]) => k === kind) ? { kind } : {}) }).eq("id", id)
  } else if (what === "replace") {
    // This template takes the place of a built-in one in owners' gallery (once it's in the gallery).
    const r = S(form, "replaces")
    const { error } = await db().from("studio_templates").update({ replaces: BUILT_IN.some((b) => b.id === r) ? r : null }).eq("id", id)
    if (error) redirect("/admin/studio?e=sql")
  } else if (what === "upgrade") {
    const t = BUILT_IN.find((x) => x.id === id)
    if (t) {
      const { data, error } = await db().from("studio_templates").insert({ name: t.name, kind: t.kind, studio: t.studio, published: false, replaces: t.id }).select("id").single()
      if (error || !data) redirect("/admin/studio?e=sql")
      fresh(); redirect(`/design-lab/${data.id}`)
    }
  } else if (what === "copy") {
    const t = [...BUILT_IN, ...(await savedTemplates(true))].find((x) => x.id === id)
    if (t) { const { data } = await db().from("studio_templates").insert({ name: `${t.name} copy`, kind: t.kind, studio: t.studio, published: false }).select("id").single(); if (data) { fresh(); redirect(`/design-lab/${data.id}`) } }
  }
  fresh()
}

export async function teamVideoUrl(filename: string, type: string): Promise<{ url?: string; publicUrl?: string; error?: string }> {
  await team()
  if (!/^video\//.test(type)) return { error: "That isn't a video." }
  const ext = (filename.split(".").pop() || "mp4").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "mp4"
  const path = `templates/${crypto.randomUUID()}.${ext}`
  const { data } = await db().storage.from("store-images").createSignedUploadUrl(path)
  if (!data) return { error: "That video didn't upload." }
  return { url: data.signedUrl, publicUrl: db().storage.from("store-images").getPublicUrl(path).data.publicUrl }
}
