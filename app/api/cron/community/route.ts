// Runs once a day (see vercel.json): each store's community emails.
// Event reminders the day before, "we miss you" after two quiet weeks, and a goodbye when a membership ends.
// Each is marked as sent, so running twice never sends twice.
import { NextResponse, type NextRequest } from "next/server"
import { formatInTimeZone } from "date-fns-tz"
import { createAdminClient } from "@/lib/supabase/admin"
import { stripeMembers, type Store } from "@/lib/store"
import { sendCommunityEmail } from "@/lib/community-mail"

export const dynamic = "force-dynamic"
export const maxDuration = 60
const DAY = 86400000

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  const db = createAdminClient()
  const origin = process.env.NEXT_PUBLIC_SITE_URL || "https://www.marvberry.com"
  const out = { reminders: 0, miss: 0, ended: 0 }
  const now = Date.now()

  // Events starting in the next 12 to 36 hours.
  const { data: events } = await db.from("store_sessions").select("id, store_id, title, starts_at, zoom_url").is("reminder_sent_at", null)
    .gte("starts_at", new Date(now + 12 * 3600000).toISOString()).lte("starts_at", new Date(now + 36 * 3600000).toISOString())
  const stores = new Map<string, Store>()
  const storeOf = async (id: string) => {
    if (!stores.has(id)) { const { data } = await db.from("stores").select("*").eq("id", id).maybeSingle(); if (data) stores.set(id, data as Store) }
    return stores.get(id)
  }
  for (const ev of events ?? []) {
    const store = await storeOf(ev.store_id)
    if (!store) continue
    const { data: rs } = await db.from("store_rsvps").select("email").eq("session_id", ev.id)
    const { data: names } = await db.from("store_members").select("email, name").eq("store_id", store.id)
    for (const r of rs ?? []) {
      const first = (names ?? []).find((n) => n.email === r.email)?.name?.split(" ")[0] ?? ""
      try {
        if (await sendCommunityEmail(store, "reminder", r.email, { first, event: ev.title, when: formatInTimeZone(new Date(ev.starts_at), "America/New_York", "EEEE 'at' h:mm a 'ET'") }, { url: `${origin}/store/${store.slug}/community`, label: "Open the community" })) out.reminders++
      } catch (e) { console.error("[community reminder]", e) }
    }
    await db.from("store_sessions").update({ reminder_sent_at: new Date().toISOString() }).eq("id", ev.id)
  }

  // Quiet members and ended memberships, store by store.
  const { data: all } = await db.from("stores").select("*").not("stripe_account_id", "is", null)
  for (const store of (all ?? []) as Store[]) {
    const paying = await stripeMembers(store)
    if (!paying.length) continue
    const { data: rows } = await db.from("store_members").select("email, name, last_seen, miss_sent_at, ended_sent_at").eq("store_id", store.id)
    const byEmail = new Map((rows ?? []).map((r) => [r.email.toLowerCase(), r]))
    for (const p of paying) {
      const r = byEmail.get(p.email)
      const first = (r?.name || p.name || "").split(" ")[0]
      const link = { url: `${origin}/store/${store.slug}/members`, label: p.active ? "Come back in" : "Rejoin any time" }
      try {
        if (p.active) {
          const seen = r?.last_seen ? new Date(r.last_seen).getTime() : p.since * 1000
          const lastMiss = r?.miss_sent_at ? new Date(r.miss_sent_at).getTime() : 0
          if (now - seen > 14 * DAY && lastMiss < seen) {
            if (await sendCommunityEmail(store, "miss", p.email, { first }, link)) out.miss++
            await db.from("store_members").upsert({ store_id: store.id, email: p.email, miss_sent_at: new Date().toISOString() }, { onConflict: "store_id,email" })
          }
        } else if (!r?.ended_sent_at) {
          if (await sendCommunityEmail(store, "ended", p.email, { first }, link)) out.ended++
          await db.from("store_members").upsert({ store_id: store.id, email: p.email, ended_sent_at: new Date().toISOString() }, { onConflict: "store_id,email" })
        }
      } catch (e) { console.error("[community member mail]", e) }
    }
  }
  return NextResponse.json(out)
}
