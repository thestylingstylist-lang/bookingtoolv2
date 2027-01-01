"use server"
// The team's OK on a Marvberry Office draft: send it as written, or set it aside for a few days.
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { isAdminEmail } from "@/lib/admin"
import { sendEmail } from "@/lib/email"
import { learn } from "@/lib/office-lessons"
import { letterHtml, para, button, esc } from "@/lib/letter"
import { sendTeamReply } from "@/app/support-actions"

async function team() {
  const { data: { user } } = await (await createClient()).auth.getUser()
  return !!user && isAdminEmail(user.email)
}

async function mark(storeId: string, key: string) {
  const db = createAdminClient()
  const { data } = await db.from("stores").select("page").eq("id", storeId).maybeSingle()
  const page = { ...((data?.page as Record<string, string> | null) ?? {}), [key]: new Date().toISOString() }
  await db.from("stores").update({ page }).eq("id", storeId)
}

export async function approveTask(id: string, to: string, subject: string, body: string, draft = ""): Promise<{ ok: boolean; message: string }> {
  if (!(await team())) return { ok: false, message: "Not allowed." }
  const [kind, target] = id.split(":")
  const text = body.trim()
  if (!text) return { ok: false, message: "Write the message first." }
  // Whatever she changed teaches Camille and Nora how she writes.
  if (draft) await learn({ who: kind === "reply" ? "Nora" : "Camille", step: kind, draft, sent: text })
  if (kind === "reply") {
    const f = new FormData()
    f.set("agent_id", `s:${target}`)
    f.set("body", text)
    const r = await sendTeamReply(null, f)
    revalidatePath("/admin/office")
    return r
  }
  if (kind !== "card" && kind !== "setup" && kind !== "stripe") return { ok: false, message: "Unknown draft." }
  // Her note in the Marvberry letter. A line written [Label](link) is a button; the sign-off at the end is her signature.
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean)
  const sign = /^Camille\s*\n/.test(paras[paras.length - 1] ?? "") ? paras.pop()!.split("\n") : ["Camille", "Your Setup Guide at Marvberry"]
  const btn = /^\[([^\]]{1,60})\]\((https?:\/\/\S+)\)$/
  const html = letterHtml({
    eyebrow: "A note from Marvberry",
    wordmark: true,
    body: paras.map((p) => { const m = p.match(btn); return m ? button(m[2], m[1]) : para(esc(p).replace(/\n/g, "<br>").replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>')) }).join(""),
    signature: sign[0] || "Camille",
    role: sign[1] || "Your Setup Guide at Marvberry",
  })
  const plain = text.replace(/^\[([^\]]{1,60})\]\((https?:\/\/\S+)\)$/gm, "$1: $2")
  const ok = await sendEmail({ to, subject: subject.trim() || "A note from Marvberry", html, text: plain, fromName: "Camille at Marvberry", replyTo: "team@marvberry.com" })
  if (!ok) return { ok: false, message: "That didn't send. Try again in a moment." }
  await mark(target, `office_${kind}`)
  revalidatePath("/admin/office")
  return { ok: true, message: `Sent to ${to}.` }
}

export async function skipTask(id: string): Promise<void> {
  if (!(await team())) return
  const [kind, target] = id.split(":")
  if (kind === "card" || kind === "setup" || kind === "stripe") await mark(target, `office_${kind}`)
  revalidatePath("/admin/office")
}
