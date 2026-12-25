"use server"

import { redirect } from "next/navigation"
import { createAdminClient } from "@/lib/supabase/admin"
import { seal, ownerAuth, newSecret, checkCode } from "@/lib/owner-2fa"
import { ownerStore } from "../owner"

const save = (storeId: string, row: Record<string, string | null>) => createAdminClient().from("store_owner_auth").upsert({ store_id: storeId, ...row, updated_at: new Date().toISOString() }, { onConflict: "store_id" })

// Step one of turning it on: a fresh secret to scan. It only takes effect once she types a code from it.
export async function startTwoStep() {
  const store = await ownerStore()
  const { error } = await save(store.id, { totp_pending: seal(newSecret()) })
  if (error) { console.error("[2fa start]", error); redirect("/shop/manage/settings?tfa=error") }
  redirect("/shop/manage/settings?tfa=scan#two-step")
}

export async function confirmTwoStep(form: FormData) {
  const store = await ownerStore()
  const { pending } = await ownerAuth(store.id)
  if (!pending || !checkCode(String(form.get("code") ?? ""), pending)) redirect("/shop/manage/settings?tfa=wrong#two-step")
  const { error } = await save(store.id, { totp_secret: seal(pending!), totp_pending: null })
  if (error) { console.error("[2fa confirm]", error); redirect("/shop/manage/settings?tfa=error") }
  redirect("/shop/manage/settings?tfa=on#two-step")
}

export async function turnOffTwoStep(form: FormData) {
  const store = await ownerStore()
  const { secret } = await ownerAuth(store.id)
  if (!secret || !checkCode(String(form.get("code") ?? ""), secret)) redirect("/shop/manage/settings?tfa=wrong#two-step")
  await save(store.id, { totp_secret: null, totp_pending: null })
  redirect("/shop/manage/settings?tfa=off#two-step")
}
