"use server"
// Claiming a gifted store: the store becomes hers, her free months start, and a sign-in link goes to her email.
import { createAdminClient } from "@/lib/supabase/admin"
import { sendEmail } from "@/lib/email"
import { signToken, storeById } from "@/lib/store"
import { siteUrl } from "@/lib/stripe"
import { giftById } from "@/lib/gifts"

export async function markOpened(id: string) {
  const g = await giftById(id)
  if (g && !g.opened_at) await createAdminClient().from("store_gifts").update({ opened_at: new Date().toISOString() }).eq("id", id)
}

export async function claimGift(id: string): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const g = await giftById(id)
  if (!g) return { ok: false, error: "This gift link isn't working. Ask the person who sent it for a new one." }
  const store = await storeById(g.store_id)
  if (!store) return { ok: false, error: "This gift link isn't working. Ask the person who sent it for a new one." }
  const db = createAdminClient()
  const owner = (store.owner_email ?? "").toLowerCase()
  // Once claimed, it's hers. Before that, the team may have used a stand-in email while building it: the gift's email takes over.
  if (owner && owner !== g.email && g.claimed_at) return { ok: false, error: "This website is already claimed. Sign in with the email it was sent to." }
  if (owner !== g.email) {
    const { data: taken } = await db.from("stores").select("id").eq("owner_email", g.email).neq("id", store.id).maybeSingle()
    if (taken) return { ok: false, error: "That email already runs another store. Write to team@marvberry.com and we'll sort it out." }
    await db.from("stores").update({ owner_email: g.email }).eq("id", store.id)
  }
  if (!g.claimed_at) {
    const until = new Date(); until.setMonth(until.getMonth() + (g.months || 1))
    await db.from("store_gifts").update({ claimed_at: new Date().toISOString(), free_until: until.toISOString() }).eq("id", id)
  }
  const link = `${siteUrl()}/shop/manage/enter?t=${encodeURIComponent(signToken({ st: store.id, e: g.email, x: Date.now() + 7 * 86400000 }))}`
  try {
    await sendEmail({
      to: g.email,
      subject: `${store.name} is yours`,
      html: `<p>${g.to_name ? `${g.to_name}, your` : "Your"} website is yours. Tap below to open your back office. The link works for 7 days, and after that you can sign in any time at marvberry.com/shop/login.</p><p><a href="${link}">Open my website</a></p><p style="color:#8A857D;font-size:13px">${g.months === 1 ? "Your first month" : `Your first ${g.months} months`} ${g.from_name ? `is a gift from ${g.from_name}` : "is a gift"}. After that, it's $9.99 a month. We'll remind you two weeks before your gift ends.</p>`,
      text: `Your website is yours. Open your back office here (the link works for 7 days):\n\n${link}\n\nAfter that, sign in any time at marvberry.com/shop/login.`,
      fromName: "Marvberry",
    })
  } catch (e) { console.error("[gift claim email]", e) }
  return { ok: true, email: g.email }
}
