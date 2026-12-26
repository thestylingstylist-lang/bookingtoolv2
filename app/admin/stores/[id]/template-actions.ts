"use server"

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { isAdminEmail } from "@/lib/admin"
import { readStudio } from "@/lib/studio"
import { toTemplate, KINDS } from "@/lib/templates"

// Save a store's finished page as a template for new owners. Team only. Her photos stay hers.
export async function saveAsTemplate(storeId: string, form: FormData) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) redirect("/team")
  const db = createAdminClient()
  const { data: store } = await db.from("stores").select("id,name,page").eq("id", storeId).maybeSingle()
  if (!store) redirect(`/admin/stores/${storeId}?t=missing`)
  const name = String(form.get("name") ?? "").trim().slice(0, 60)
  const kind = String(form.get("kind") ?? "")
  if (!name || !KINDS.some(([k]) => k === kind)) redirect(`/admin/stores/${storeId}?t=name`)
  if (!(store.page as Record<string, string> | null)?.studio) redirect(`/admin/stores/${storeId}?t=nopage`)
  const studio = toTemplate(readStudio(store.page as Record<string, string>, store.name), store.name)
  const { error } = await db.from("studio_templates").insert({ name, kind, studio, from_store: store.id })
  redirect(`/admin/stores/${storeId}?t=${error ? "error" : "saved"}`)
}
