import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"

// How Camille and Nora learn to write: every time Alecia changes a draft before sending it, the draft and
// her version are kept. Each new draft is written after reading them, so they write more like her each time.
export type Lesson = { who: "Camille" | "Nora"; step: string; draft: string; sent: string; at: string }

const BUCKET = "store-files"
const PATH = "_team/office/lessons.json"

// Alecia's own words, the first lessons. Style only: the facts in them belong to those owners.
const FIRST: Lesson[] = [
  { who: "Camille", step: "stripe", at: "2027-01-01", draft: "", sent: "Hi Erica,\n\nWelcome to Marvberry. I noticed you haven't set up your site yet. Is there something we can help you with?\n\nHere's the link. All you do is click and set up your Stripe. It's super simple, and then you're able to start accepting payments.\n\nAlso, if you haven't done so yet, before you transfer from Acuity, remember to grab your client list, your emails and your booking appointments. This way we can start helping you with your marketing.\n\nCamille\nYour Setup Guide at Marvberry" },
  { who: "Camille", step: "card", at: "2027-01-01", draft: "", sent: "Hi Saniki,\n\nWelcome to Marvberry. I'm Camille.\n\nYour account is set up and your website is almost finished. All that's pending is for you to add your card, so we can continue with your branding, your messaging and writing your copy, and you can start accepting bookings online.\n\nCamille\nYour Setup Guide at Marvberry" },
]

export async function lessons(): Promise<Lesson[]> {
  try {
    const { data } = await createAdminClient().storage.from(BUCKET).download(PATH)
    const saved = data ? (JSON.parse(await data.text()) as Lesson[]) : []
    return [...FIRST, ...saved]
  } catch {
    return FIRST
  }
}

export async function learn(l: Omit<Lesson, "at">) {
  if (!l.draft.trim() || l.draft.trim() === l.sent.trim()) return
  try {
    const all = (await lessons()).filter((x) => !FIRST.includes(x))
    const next = [...all, { ...l, at: new Date().toISOString() }].slice(-30)
    await createAdminClient().storage.from(BUCKET).upload(PATH, new Blob([JSON.stringify(next)], { type: "application/json" }), { upsert: true, contentType: "application/json" })
  } catch (e) {
    console.error("[office lessons]", e)
  }
}

// What goes into the writer's brief: her most recent versions, newest last.
export function lessonText(all: Lesson[], who: Lesson["who"]) {
  const mine = all.filter((x) => x.who === who).slice(-8)
  if (!mine.length) return ""
  return `How Alecia writes these notes. Each one is how she wrote or rewrote a note herself. Learn her voice from them: her warmth, her rhythm, her words, how she speaks to the one person. Write like her. Never copy their facts (names, businesses, steps); use only the facts you're given.\n\n${mine.map((x, i) => `Example ${i + 1}${x.draft ? " (she changed the draft to this)" : ""}:\n${x.sent}`).join("\n\n")}`
}
