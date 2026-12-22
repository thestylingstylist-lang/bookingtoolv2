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
    const { data: store } = await createAdminClient().from("stores").select("id, name").eq("owner_email", email).maybeSingle()
    if (store) {
      const h = await headers()
      const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`
      const link = `${origin}/shop/manage/enter?t=${encodeURIComponent(signToken({ st: store.id, e: email, x: Date.now() + 30 * 60 * 1000 }))}`
      await sendEmail({
        to: email,
        subject: `Sign in to manage ${store.name}`,
        html: `<p>Here's your link to manage ${store.name} on Marvberry Shop. It works for 30 minutes.</p><p><a href="${link}">Manage my store</a></p>`,
        text: `Here's your link to manage ${store.name} on Marvberry Shop. It works for 30 minutes.\n\n${link}`,
        fromName: "Marvberry Shop",
      })
    }
  } catch (e) {
    console.error("[shop owner sign-in]", e)
  }
  // Same answer either way, so the form never reveals which emails run a store.
  return { sent: true }
}
