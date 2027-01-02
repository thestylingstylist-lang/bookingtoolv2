import "server-only"
// Marvberry Office: what Camille (new owners) and Nora (support) would send next.
// Nothing goes out on its own: every draft waits here for the team's OK while they learn the Marvberry voice.
import { createAdminClient } from "@/lib/supabase/admin"
import { signToken } from "@/lib/store"
import { siteUrl } from "@/lib/stripe"
import { shopPlan } from "@/app/shop/manage/settings/billing"
import { giftFreeUntil } from "@/lib/gifts"
import { askClaude } from "@/lib/ai"
import { stripe } from "@/lib/stripe"
import { lessons, lessonText } from "@/lib/office-lessons"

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

export { VOICE } from "@/lib/nora"
import { VOICE, HOLD } from "@/lib/nora"

// Camille, Your Setup Guide at Marvberry: writes each follow-up to one person, not from a template.
const CAMILLE = `You are Camille, Your Setup Guide at Marvberry. Marvberry is one back office where small business owners run their website, booking, shop, coaching and community.
Write a short email to one new owner, the way a kind person who's here to serve them would write it. Warm, personal, plain words, short sentences. Client-centred: it's about them and their business, not about Marvberry.
Ask for one thing only: the next step you're given. Say what it does for them, in one or two lines, and that it's simple.
The first goal is to hear back from them, so it should feel easy to reply.
No hype, no exclamation marks, no emojis, no filler like "no rush" or "no tech skills needed". Never say "realtor". No gendered words. Never promise what Marvberry can't do.
Plain text only. Start with "Hi" and their first name. End with "Camille" on one line and "Your Setup Guide at Marvberry" on the next. Nothing after that.`

// Their first name when setup didn't catch it: the owner on their team, if it's a person's name and not the business name.
async function ownerFirst(storeId: string, storeName: string) {
  const { data } = await createAdminClient().from("store_staff").select("name").eq("store_id", storeId).order("position").limit(1)
  const n = String(data?.[0]?.name ?? "").trim()
  if (n && n.toLowerCase() !== storeName.trim().toLowerCase()) return first(n)
  // Last place to look: the name on their card at checkout.
  try {
    const { data: st } = await createAdminClient().from("stores").select("owner_email").eq("id", storeId).maybeSingle()
    const email = String(st?.owner_email ?? "")
    if (!email) return ""
    const c = (await stripe().customers.list({ email, limit: 5 })).data.find((x) => x.name)
    return c?.name && c.name.trim().toLowerCase() !== storeName.trim().toLowerCase() ? first(c.name) : ""
  } catch { return "" }
}

// Nothing on their store yet: no services and no products.
async function hasNothing(storeId: string) {
  const db = createAdminClient()
  const [a, b] = await Promise.all([
    db.from("store_services").select("id", { count: "exact", head: true }).eq("store_id", storeId),
    db.from("store_products").select("id", { count: "exact", head: true }).eq("store_id", storeId),
  ])
  if (a.error || b.error) return false
  return (a.count ?? 0) + (b.count ?? 0) === 0
}

export async function officeTasks(): Promise<Task[]> {
  const db = createAdminClient()
  const tasks: Task[] = []
  const { data: stores } = await db.from("stores").select("id, name, slug, owner_email, page, created_at, stripe_account_id").order("created_at")

  const taught = await lessons()
  // Camille: owners who haven't added their card, connected their Stripe, or finished setting up. One note per store at a time.
  await Promise.all((stores ?? []).map(async (s) => {
    const email = String(s.owner_email ?? "").toLowerCase()
    if (!email) return
    const page = (s.page ?? {}) as Record<string, string>
    const name = first(page.owner_name ?? "") || await ownerFirst(s.id, String(s.name ?? ""))
    const day = Date.now() - new Date(String(s.created_at)).getTime() > 86400000
    const plan = await shopPlan(s.id, email).catch(() => ({ status: "none" as const }))
    // One step at a time, the very next one, with one button. The first goal is to hear back from them.
    const site = siteUrl()
    const gift = await giftFreeUntil(s.id).catch(() => null)
    const paid = plan.status !== "none" || !!(gift && gift.getTime() > Date.now())
    const from = ["Shopify", "Acuity", "Wix", "Calendly"].includes(page.ob_from ?? "") ? page.ob_from : ""
    const nothingYet = await hasNothing(s.id)
    const help = "If you'd like, just reply and we'll do it together. I can also help with anything else, like the words on your site."
    let kind = "", why = "", subject = "", lines: string[] = [], btn: [string, string] | null = null
    if (!paid && !recent(page.office_card)) {
      kind = "card"; why = "No card on file yet"; subject = `Keep ${s.name} going`
      const link = `${site}/shop/pay/${encodeURIComponent(signToken({ st: s.id, e: email, k: "pay", x: Date.now() + 30 * 86400000 }))}`
      lines = [`${s.name} is set up and waiting for you. Add your card to keep it going.`]
      btn = ["Add my card", link]
    } else if (day && nothingYet && !recent(page.office_setup)) {
      kind = "setup"; why = `Nothing brought over yet${from ? ` from ${from}` : ""}`; subject = from ? `Let's bring ${from} over` : "Let's get your services in"
      lines = [from ? `Let's bring your ${from} ${from === "Shopify" || from === "Wix" ? "store" : "booking"} over to Marvberry, so your clients can find you here.` : "Let's get your services and products into Marvberry, so your clients can find you here."]
      btn = [from ? "Bring it over" : "Add them now", `${site}${from === "Shopify" || from === "Wix" ? "/shop/manage/products/import" : "/shop/manage/services/import"}`]
    } else if (!s.stripe_account_id && day && !recent(page.office_stripe)) {
      kind = "stripe"; why = "Stripe not connected"; subject = "One step to taking bookings"
      lines = ["Connect your Stripe so your clients can pay you when they book, and your link goes live."]
      btn = ["Connect Stripe", `${site}/shop/manage/settings`]
    }
    if (!kind) return
    // Moving from another platform: remind them to take their clients with them, so we can help with marketing.
    const tip = from && !recent(page.office_tip) ? `Also, if you haven't yet, before you leave ${from}, download your client list, their emails and your booking appointments. That way we can start helping you with your marketing right away.` : ""
    const fallback = [`Hi ${name || "there"},`, ...lines, btn ? `[${btn[0]}](${btn[1]})` : "", tip, help, "Camille\nYour Setup Guide at Marvberry"].filter(Boolean).join("\n\n")
    // Camille writes to this one person, in her own words. The button line stays exactly as given.
    const facts = [
      `Owner's first name: ${name || "(not known, so open warmly without a name)"}`,
      `Business: ${s.name}`,
      `First note from Camille to them: ${!page.office_card && !page.office_setup && !page.office_stripe ? "yes, so introduce yourself: welcome them to Marvberry and say you're Camille" : "no, you've written before"}`,
      `The one next step: ${lines.join(" ")}`,
      btn ? `Put this button line on its own, exactly as written: [${btn[0]}](${btn[1]})` : "",
      tip ? `Add this reminder near the end, in your words: ${tip}` : "",
      "End by inviting them to reply, offering to do it together or help with anything else, like the words on their site.",
    ].filter(Boolean).join("\n")
    const written = await askClaude(`${CAMILLE}\n\n${lessonText(taught, "Camille")}`, facts).catch(() => null)
    const body = written && btn && written.includes(`[${btn[0]}](${btn[1]})`) ? written.trim() : fallback
    tasks.push({
      id: `${kind}:${s.id}`, who: "Camille", why, to: email, store: s.name, storeId: s.id, subject,
      // Plain words. A line written [Label](link) becomes a button in the email. Whoever sends it signs it: Camille.
      body,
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
    // Waiting on the team: the owner wrote last, or Nora passed it on with her hold line.
    t.waiting = !m.from_team || String(m.body).startsWith(HOLD)
    threads.set(e, t)
  }
  const waiting = [...threads.entries()].filter(([, t]) => t.waiting).slice(0, 8)
  await Promise.all(waiting.map(async ([email, t]) => {
    const convo = t.msgs.slice(-8).map((m) => `${m.team ? "Marvberry" : "Owner"}: ${m.body}`).join("\n")
    const draft = await askClaude(`${VOICE}\n\n${lessonText(taught, "Nora")}`, `A store owner (${t.name || "a store"}) wrote in to Marvberry support. Nora told them she would check and get back to them if her last line says so. Write the team's follow-up reply.\n\n${convo}`)
    tasks.push({
      id: `reply:${email}`, who: "Nora", why: (() => { const own = [...t.msgs].reverse().find((m) => !m.team); const passed = t.msgs[t.msgs.length - 1].team; return `${passed ? "Nora passed this to you" : "Waiting on a reply"}: "${(own?.body ?? "").slice(0, 90)}"` })(), to: email, store: t.name || email, storeId: null,
      subject: "",
      body: draft ?? `Hi,\n\nThanks for writing in. We're looking into this now and will get back to you today.\n\nNora\nHere to Help at Marvberry`,
    })
  }))

  const order = { card: 0, setup: 1, stripe: 2, reply: 3 } as Record<string, number>
  return tasks.sort((a, b) => (order[a.id.split(":")[0]] ?? 9) - (order[b.id.split(":")[0]] ?? 9))
}
