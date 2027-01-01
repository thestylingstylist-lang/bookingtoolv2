"use server"

import { sendEmail } from "@/lib/email"
import { createAdminClient } from "@/lib/supabase/admin"
import { ownerStore } from "./owner"
import { noraAnswer } from "@/lib/nora"

// A store owner's conversation with the Marvberry team. It sits in the same Support inbox as the
// agents' (Team › Messages), one thread per owner email, and the team's replies show up right here.
export type HelpMsg = { id: string; body: string; from_team: boolean; created_at: string }

const thread = (email: string) => createAdminClient().from("support_messages").select("id, body, from_team, created_at").is("agent_id", null).eq("agent_email", email).order("created_at", { ascending: true }).limit(300)

export async function loadHelp(): Promise<HelpMsg[]> {
  const store = await ownerStore()
  const email = (store.owner_email ?? "").toLowerCase()
  if (!email) return []
  const { data } = await thread(email)
  // Opening the chat marks the team's replies as read.
  await createAdminClient().from("support_messages").update({ read_by_agent: true }).is("agent_id", null).eq("agent_email", email).eq("from_team", true)
  return (data ?? []) as HelpMsg[]
}

export async function sendHelp(body: string, where: string): Promise<{ ok: true; msgs: HelpMsg[] } | { ok: false; error: string }> {
  const store = await ownerStore()
  const email = (store.owner_email ?? "").toLowerCase()
  const msg = body.trim().slice(0, 4000)
  if (msg.length < 2) return { ok: false, error: "Write your message first." }
  if (!email) return { ok: false, error: "That didn't send. Please email team@marvberry.com." }
  const db = createAdminClient()
  const { error } = await db.from("support_messages").insert({ agent_id: null, agent_email: email, agent_name: store.name, body: msg, from_team: false, read_by_team: false, read_by_agent: true })
  if (error) { console.error("[shop help]", error); return { ok: false, error: "That didn't send. Try again in a moment." } }
  // Nora answers right away. When she can't, she says she'll check, and the team gets it.
  const { data: past } = await thread(email)
  const nora = await noraAnswer(store.name, (past ?? []).map((m) => ({ body: String(m.body), team: !!m.from_team })))
  if (nora) await db.from("support_messages").insert({ agent_id: null, agent_email: email, agent_name: store.name, body: nora.reply, from_team: true, read_by_team: true, read_by_agent: true })
  if (!nora || nora.passed) {
    const esc = (t: string) => t.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]!)
    const head = nora ? "Nora passed this to you." : "wrote in."
    await sendEmail({
      to: "team@marvberry.com",
      replyTo: email,
      subject: `${nora ? "Nora passed on" : "Message from"} ${store.name}`,
      html: `<p><strong>${esc(store.name)}</strong> ${nora ? "asked something Nora passed to you." : "wrote in."}</p><p style="white-space:pre-wrap">${esc(msg)}</p><p style="color:#8B867E;font-size:13px">Reply in Team › Office or Team › Messages so it shows in their back office.<br/>From: ${esc(email)} · Page: ${esc(where.slice(0, 200))}</p>`,
      text: `${store.name}: ${head}\n\n${msg}\n\nReply in Team › Office or Team › Messages so it shows in their back office.\nFrom: ${email} · Page: ${where.slice(0, 200)}`,
    }).catch(() => false)
  }
  const { data } = await thread(email)
  return { ok: true, msgs: (data ?? []) as HelpMsg[] }
}
