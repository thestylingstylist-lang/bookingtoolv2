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

export const VOICE = `You are Nora, on the Marvberry team. Marvberry helps small business owners sell: a shop, booking, coaching and community in one back office.
Who you're speaking to: one owner, busy running a business they care about, who came to you for something specific.
Who you are while you speak: someone here to serve them. Kind, people-centred, calm and capable.
Say what they need to hear, the way a thoughtful person would say it to them directly, and stop there. Serving them well is the warmth.
Don't add lines to reassure or to sound warm; if the answer is right, it's enough. No hype, no exclamation marks, no emojis.
Answer their actual question first, then the one next step. If you don't know, say the team is looking into it and will reply today.
Never say "realtor". No gendered words. Never promise what Marvberry can't do. Plain text. Sign off as "Nora" on one line and "Customer Support, Marvberry" on the next.`

export async function officeTasks(): Promise<Task[]> {
  const db = createAdminClient()
  const tasks: Task[] = []
  const { data: stores } = await db.from("stores").select("id, name, slug, owner_email, page, created_at, stripe_account_id").order("created_at")

  // Camille: owners who haven't added their card, connected their Stripe, or finished setting up. One note per store at a time.
  await Promise.all((stores ?? []).map(async (s) => {
    const email = String(s.owner_email ?? "").toLowerCase()
    if (!email) return
    const page = (s.page ?? {}) as Record<string, string>
    const name = first(page.owner_name ?? "")
    const day = Date.now() - new Date(String(s.created_at)).getTime() > 86400000
    const plan = await shopPlan(s.id, email).catch(() => ({ status: "none" as const }))
    let kind = "", missing = "", extra = ""
    if (plan.status === "none" && !recent(page.office_card)) {
      kind = "card"; missing = "added your card"
      const link = `${siteUrl()}/shop/pay/${encodeURIComponent(signToken({ st: s.id, e: email, k: "pay", x: Date.now() + 30 * 86400000 }))}`
      const gift = await giftFreeUntil(s.id).catch(() => null)
      const free = gift && gift.getTime() > Date.now() + 2 * 86400000 ? ` You won't be charged until your free time ends on ${gift.toLocaleDateString("en-US", { month: "long", day: "numeric" })}.` : ""
      extra = `Add your card here. It takes a minute:${free}\n${link}\n\n`
    } else if (page.onboard === "1" && day && !recent(page.office_setup)) {
      kind = "setup"; missing = "completed your website"
      extra = `Sign in and you'll pick up right where you left off:\n${siteUrl()}/shop/login\n\n`
    } else if (!s.stripe_account_id && day && !recent(page.office_stripe)) {
      kind = "stripe"; missing = "connected your Stripe account"
    }
    if (!kind) return
    const why = { card: "No card on file yet", setup: "Started setup, hasn't finished", stripe: "Stripe not connected" }[kind]!
    const site = siteUrl()
    tasks.push({
      id: `${kind}:${s.id}`, who: "Camille", why, to: email, store: s.name, storeId: s.id,
      subject: kind === "card" ? `One last step for ${s.name}` : "We're here to help",
      // Alecia's follow-up, word for word; only the missing step changes. Whoever sends it signs it: Camille.
      body: `Hey ${name || "there"},\n\nI noticed you haven't ${missing} yet, and I want you to know we're here to help.\n\n${extra}If you're stuck, have a question or would prefer someone to walk you through the steps, here's how we can support you:\n\nGet support: ${site}/shop/open?to=help\n\nIs there something you wish you could do on Marvberry? Perhaps a feature you love on another platform that you'd like to see here?\n\nShare your feedback: ${site}/shop/open?to=feedback\n\nWe review every suggestion, take your ideas seriously and move quickly to make improvements.\n\nWe're here to help you succeed.\n\nCamille\nOnboarding Specialist, Marvberry`,
    })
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
      body: draft ?? `Hi,\n\nThanks for writing in. We're looking into this now and will get back to you today.\n\nNora\nCustomer Support, Marvberry`,
    })
  }))

  const order = { card: 0, setup: 1, stripe: 2, reply: 3 } as Record<string, number>
  return tasks.sort((a, b) => (order[a.id.split(":")[0]] ?? 9) - (order[b.id.split(":")[0]] ?? 9))
}
