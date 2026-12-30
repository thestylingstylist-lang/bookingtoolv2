"use server"

import { headers } from "next/headers"
import { createAdminClient } from "@/lib/supabase/admin"
import { sendEmail } from "@/lib/email"
import { signToken } from "@/lib/store"

// A shop owner types their email; if it runs a store, they get a sign-in link. No passwords.
export async function sendOwnerLink(_prev: unknown, form: FormData): Promise<{ sent: boolean; error?: string }> {
  const email = String(form.get("email") ?? "").trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { sent: false, error: "Enter a valid email address." }
  try {
    const { storesFor } = await import("@/lib/my-stores")
    const mine = await storesFor(email)
    const store = mine[0]
    if (store) {
      const label = mine.length > 1 ? "your stores" : store.name
      const h = await headers()
      const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`
      const link = `${origin}/shop/manage/enter?t=${encodeURIComponent(signToken({ st: store.id, e: email, x: Date.now() + 30 * 60 * 1000 }))}`
      await sendEmail({
        to: email,
        subject: `Sign in to manage ${label}`,
        html: `<p>Here's your link to manage ${label} on Marvberry Shop. It works for 30 minutes.</p><p><a href="${link}">${mine.length > 1 ? "Open my stores" : "Manage my store"}</a></p>`,
        text: `Here's your link to manage ${label} on Marvberry Shop. It works for 30 minutes.\n\n${link}`,
        fromName: "Marvberry Shop",
      })
    }
  } catch (e) {
    console.error("[shop owner sign-in]", e)
  }
  // Same answer either way, so the form never reveals which emails run a store.
  return { sent: true }
}

// Email and password. Same answer for a wrong email or a wrong password, so it never reveals who runs a store.
export async function ownerPasswordSignIn(_prev: unknown, form: FormData): Promise<{ error?: string }> {
  const { redirect } = await import("next/navigation")
  const { cookies } = await import("next/headers")
  const { checkPassword } = await import("@/lib/member-auth")
  const { OWNER_COOKIE } = await import("@/lib/store")
  const email = String(form.get("email") ?? "").trim().toLowerCase()
  const pw = String(form.get("password") ?? "")
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !pw) return { error: "Enter your email and password." }
  let storeId = ""
  try {
    const db = createAdminClient()
    // With several stores, the password of any one of them signs in.
    const { storesFor } = await import("@/lib/my-stores")
    for (const store of await storesFor(email)) {
      const { data: auth } = await db.from("store_owner_auth").select("password_hash").eq("store_id", store.id).maybeSingle()
      if (checkPassword(pw, auth?.password_hash)) { storeId = store.id; break }
    }
  } catch (e) {
    console.error("[owner password sign-in]", e)
  }
  if (!storeId) return { error: "That email and password don't match. Try again, or email yourself a sign-in link." }
  const { afterFirstStep } = await import("@/lib/owner-2fa")
  const next = await afterFirstStep(storeId, email)
  ;(await cookies()).set(...next.cookie)
  void OWNER_COOKIE
  redirect(next.to)
  return {}
}
