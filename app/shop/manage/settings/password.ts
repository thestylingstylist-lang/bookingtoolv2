"use server"

import { redirect } from "next/navigation"
import { createAdminClient } from "@/lib/supabase/admin"
import { hashPassword } from "@/lib/member-auth"
import { ownerStore } from "../owner"

// Set or change her password for signing in to her back office.
export async function setOwnerPassword(form: FormData) {
  const store = await ownerStore()
  const pw = String(form.get("password") ?? "")
  const again = String(form.get("again") ?? "")
  if (pw.length < 8) redirect("/shop/manage/settings?pw=short")
  if (pw !== again) redirect("/shop/manage/settings?pw=match")
  const { error } = await createAdminClient().from("store_owner_auth").upsert({ store_id: store.id, password_hash: hashPassword(pw), updated_at: new Date().toISOString() }, { onConflict: "store_id" })
  if (error) { console.error("[owner password]", error); redirect("/shop/manage/settings?pw=error") }
  redirect("/shop/manage/settings?pw=saved")
}

export async function hasOwnerPassword(storeId: string): Promise<boolean> {
  try {
    const { data } = await createAdminClient().from("store_owner_auth").select("password_hash").eq("store_id", storeId).maybeSingle()
    return !!data?.password_hash
  } catch { return false }
}
