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

// Change her sign-in email. Typed twice, never one another store uses. The new address gets a sign-in link
// right away, so whoever owns it can get in without a password. This browser stays signed in under the new email.
export async function changeOwnerEmail(form: FormData) {
  const store = await ownerStore()
  const email = String(form.get("email") ?? "").trim().toLowerCase()
  const again = String(form.get("email_again") ?? "").trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect("/shop/manage/settings?em=invalid#sign-in")
  if (email !== again) redirect("/shop/manage/settings?em=match#sign-in")
  if (email === (store.owner_email ?? "").toLowerCase()) redirect("/shop/manage/settings?em=same#sign-in")
  const db = createAdminClient()
  const { data: taken } = await db.from("stores").select("id").eq("owner_email", email).neq("id", store.id).maybeSingle()
  if (taken) redirect("/shop/manage/settings?em=taken#sign-in")
  const { error } = await db.from("stores").update({ owner_email: email }).eq("id", store.id)
  if (error) { console.error("[owner email]", error); redirect("/shop/manage/settings?em=error#sign-in") }
  try {
    const { headers, cookies } = await import("next/headers")
    const { signToken } = await import("@/lib/store")
    const { sendEmail } = await import("@/lib/email")
    const { ownerCookie } = await import("@/lib/owner-2fa")
    const h = await headers()
    const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`
    const link = `${origin}/shop/manage/enter?t=${encodeURIComponent(signToken({ st: store.id, e: email, x: Date.now() + 7 * 86400000 }))}`
    await sendEmail({
      to: email,
      subject: `Your sign-in for ${store.name}`,
      html: `<p>This is now the email that signs in to ${store.name} on Marvberry Shop.</p><p><a href="${link}">Open my store</a></p><p>This link works for 7 days. After that, sign in with this email at marvberry.com/login.</p>`,
      text: `This is now the email that signs in to ${store.name} on Marvberry Shop.\n\nOpen my store: ${link}\n\nThis link works for 7 days. After that, sign in with this email at marvberry.com/login.`,
      fromName: "Marvberry Shop",
    })
    ;(await cookies()).set(...ownerCookie(store.id, email))
  } catch (e) { console.error("[owner email notice]", e) }
  redirect("/shop/manage/settings?em=saved#sign-in")
}
