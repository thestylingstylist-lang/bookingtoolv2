"use server"

import { sendEmail } from "@/lib/email"
import { ownerStore } from "./owner"

// A store owner's question from the Help button. For now it comes to the Marvberry team by email,
// and the reply goes straight back to the owner's inbox.
export async function sendHelp(_prev: { ok?: boolean; error?: string } | null, form: FormData): Promise<{ ok?: boolean; error?: string }> {
  const store = await ownerStore()
  const msg = String(form.get("message") ?? "").trim().slice(0, 4000)
  const where = String(form.get("where") ?? "").slice(0, 200)
  if (msg.length < 3) return { error: "Tell us a little about what you need." }
  const esc = (t: string) => t.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!)
  const owner = store.owner_email ?? ""
  const ok = await sendEmail({
    to: "team@marvberry.com",
    ...(owner ? { replyTo: owner } : {}),
    subject: `Help: ${store.name}`,
    html: `<p><strong>${esc(store.name)}</strong> needs help.</p><p style="white-space:pre-wrap">${esc(msg)}</p><p style="color:#8B867E;font-size:13px">From: ${esc(owner || "no email on file")}<br/>Page: ${esc(where)}<br/>Store: /store/${esc(store.slug)}</p>`,
    text: `${store.name} needs help.\n\n${msg}\n\nFrom: ${owner || "no email on file"}\nPage: ${where}\nStore: /store/${store.slug}`,
  })
  return ok ? { ok: true } : { error: "That didn't send. Please try again, or email team@marvberry.com." }
}
