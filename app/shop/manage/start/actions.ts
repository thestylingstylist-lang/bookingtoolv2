"use server"
// "Start here" progress: which steps the owner has done or skipped, kept on the store.
import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { ownerStore } from "../owner"

async function write(fn: (done: string[]) => string[]) {
  const store = await ownerStore()
  const db = createAdminClient()
  const { data } = await db.from("stores").select("page").eq("id", store.id).maybeSingle()
  const page = (data?.page as Record<string, string> | null) ?? {}
  const done = (page.start_done ?? "").split(",").filter(Boolean)
  await db.from("stores").update({ page: { ...page, start_done: [...new Set(fn(done))].join(",").slice(0, 400) } }).eq("id", store.id)
  revalidatePath("/shop/manage")
}
export async function markStep(key: string) { if (/^[a-z]{2,12}$/.test(key)) await write((d) => [...d, key]) }
export async function hideStart() { await write((d) => [...d, "hidden"]) }
