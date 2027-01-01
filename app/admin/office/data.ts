import "server-only"
// Marvberry Office: what Camille (new owners) and Nora (support) would send next.
// Nothing goes out on its own: every draft waits here for the team's OK while they learn the Marvberry voice.
import { createAdminClient } from "@/lib/supabase/admin"
import { signToken } from "@/lib/store"
import { siteUrl } from "@/lib/stripe"
import { shopPlan } from "@/app/shop/manage/settings/billing"
import { giftFreeUntil } from "@/lib/gifts"
import { askClaude } from "@/lib/ai"

export type Task = {
  id: string // kind:target, also the key that hides it once sent or skipped
  who: "Camille" | "Nora"
  why: string
  to: string
  store: string
  storeId: string | null
  subject: string
  body: string
}

const QUIET_DAYS = 5
const first = (n: string) => n.trim().split(/\s+/)[0] || ""
const recent = (iso?: string) => !!iso && Date.now() - new Date(iso).getTime() < QUIET_DAYS * 86400000

export const VOICE = `You write for Marvberry, software that helps small business owners sell online: a shop, booking, coaching and community in one back office.
Write like a warm, capable person talking to one friend. Short sentences, plain words, contractions. No hype, no exclamation marks, no "we're thrilled", no emojis.
Never say "realtor". No gendered words. Don't promise anything Marvberry can't do. Answer the actual question first, in one or two lines, then the next step.
If you don't know the answer, say the team will look into it and reply today. Keep it under 120 words. Sign off as "Nora at Marvberry". Plain text only.`

export async function officeTasks(): Promise<Task[]> {
  const db = createAdminClient()
  const tasks: Task[] = []
  const { data: stores } = await db.from("stores").select("id, name, slug, owner_email, page, created_at, stripe_account_id").order("created_at")

  // Camille: every store with an owner but no plan on file yet, and owners stuck partway through the welcome questions.
  await Promise.all((stores ?? []).map(async (s) => {
    const email = String(s.owner_email ?? "").toLowerCase()
    if (!email) return
    const page = (s.page ?? {}) as Record<string, string>
    const name = first(page.owner_name ?? "")
    const hi = name ? `Hi ${name},` : "Hi,"
    const plan = await shopPlan(s.id, email).catch(() => ({ status: "none" as const }))
    if (plan.status === "none" && !recent(page.office_card)) {
      const link = `${siteUrl()}/shop/pay/${encodeURIComponent(signToken({ st: s.id, e: email, k: "pay", x: Date.now() + 30 * 86400000 }))}`
      const gift = await giftFreeUntil(s.id).catch(() => null)
      const free = gift && gift.getTime() > Date.now() + 2 * 86400000
        ? `\n\nYou won't be charged until your free time is up on ${gift.toLocaleDateString("en-US", { month: "long", day: "numeric" })}.`
        : ""
      tasks.push({
        id: `card:${s.id}`, who: "Camille", why: "No card on file yet", to: email, store: s.name, storeId: s.id,
        subject: `One last step for ${s.name}`,
        body: `${hi}\n\n${s.name} is set up on Marvberry and ready to go.\n\nThe last step is adding your card, so your store stays on. It takes a minute:\n\n${link}${free}\n\nAny questions, just reply here or tap "Need help?" in your back office.\n\nCamille at Marvberry`,
      })
    }
    const startedAgo = Date.now() - new Date(String(s.created_at)).getTime()
    if (page.onboard === "1" && startedAgo > 86400000 && !recent(page.office_setup)) {
      tasks.push({
        id: `setup:${s.id}`, who: "Camille", why: "Started setup, hasn't finished", to: email, store: s.name, storeId: s.id,
        subject: "Your back office is almost ready",
        body: `${hi}\n\nYou're a few questions away from your back office being ready. Sign in and you'll pick up right where you left off:\n\n${siteUrl()}/shop/login\n\nIf anything got in the way, just reply. We'll help you finish.\n\nCamille at Marvberry`,
      })
    }
  }))

  // Nora: owners waiting on a reply in the Need help? chat. She drafts the answer.
  const { data: msgs } = await db.from("support_messages").select("agent_email, agent_name, body, from_team, created_at").is("agent_id", null).order("created_at", { ascending: true }).limit(2000)
  const threads = new Map<string, { name: string; msgs: { body: string; team: boolean }[]; waiting: boolean }>()
  for (const m of msgs ?? []) {
    const e = String(m.agent_email ?? "").toLowerCase()
    if (!e) continue
    const t = threads.get(e) ?? { name: "", msgs: [], waiting: false }
    if (!m.from_team) t.name = String(m.agent_name ?? t.name)
    t.msgs.push({ body: String(m.body), team: !!m.from_team })
    t.waiting = !m.from_team
    threads.set(e, t)
  }
  const waiting = [...threads.entries()].filter(([, t]) => t.waiting).slice(0, 8)
  await Promise.all(waiting.map(async ([email, t]) => {
    const convo = t.msgs.slice(-8).map((m) => `${m.team ? "Marvberry" : "Owner"}: ${m.body}`).join("\n")
    const draft = await askClaude(VOICE, `A store owner (${t.name || "a store"}) wrote in to Marvberry support. Write the reply.\n\n${convo}`)
    tasks.push({
      id: `reply:${email}`, who: "Nora", why: `Waiting on a reply: "${t.msgs[t.msgs.length - 1].body.slice(0, 90)}"`, to: email, store: t.name || email, storeId: null,
      subject: "",
      body: draft ?? `Hi,\n\nThanks for writing in. We're looking into this now and will get back to you today.\n\nNora at Marvberry`,
    })
  }))

  const order = { card: 0, setup: 1, reply: 2 } as Record<string, number>
  return tasks.sort((a, b) => (order[a.id.split(":")[0]] ?? 9) - (order[b.id.split(":")[0]] ?? 9))
}
