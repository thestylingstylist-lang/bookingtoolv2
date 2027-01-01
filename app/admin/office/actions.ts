"use server"
// The team's OK on a Marvberry Office draft: send it as written, or set it aside for a few days.
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { isAdminEmail } from "@/lib/admin"
import { sendEmail } from "@/lib/email"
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

export async function approveTask(id: string, to: string, subject: string, body: string): Promise<{ ok: boolean; message: string }> {
  if (!(await team())) return { ok: false, message: "Not allowed." }
  const [kind, target] = id.split(":")
  const text = body.trim()
  if (!text) return { ok: false, message: "Write the message first." }
  if (kind === "reply") {
    const f = new FormData()
    f.set("agent_id", `s:${target}`)
    f.set("body", text)
    const r = await sendTeamReply(null, f)
    revalidatePath("/admin/office")
    return r
  }
  if (kind !== "card" && kind !== "setup") return { ok: false, message: "Unknown draft." }
  const esc = (t: string) => t.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!)
  const html = text.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>").replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>')}</p>`).join("")
  const ok = await sendEmail({ to, subject: subject.trim() || "A note from Marvberry", html, text, fromName: "Marvberry", replyTo: "team@marvberry.com" })
  if (!ok) return { ok: false, message: "That didn't send. Try again in a moment." }
  await mark(target, kind === "card" ? "office_card" : "office_setup")
  revalidatePath("/admin/office")
  return { ok: true, message: `Sent to ${to}.` }
}

export async function skipTask(id: string): Promise<void> {
  if (!(await team())) return
  const [kind, target] = id.split(":")
  if (kind === "card" || kind === "setup") await mark(target, kind === "card" ? "office_card" : "office_setup")
  revalidatePath("/admin/office")
}
