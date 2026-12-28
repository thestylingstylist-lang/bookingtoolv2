"use server"

import { headers } from "next/headers"
import { formatInTimeZone, fromZonedTime } from "date-fns-tz"
import { createAdminClient } from "@/lib/supabase/admin"
import { storeBySlug, usd } from "@/lib/store"
import { stripe } from "@/lib/stripe"
import { sendEmail } from "@/lib/email"
import { services, staff, appointments, clients, allAppointments, statsFor, priceFor, openTimes, tzOf, rulesOf, placeFor, placeLine, type Appointment } from "@/lib/booking"

const origin = async () => { const h = await headers(); return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}` }

// Open times for one day: whoever is free, or one team member if she picked one.
export async function timesFor(slug: string, serviceId: string, day: string, staffId: string | null) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return []
  const store = await storeBySlug(slug)
  if (!store) return []
  const tz = tzOf(store)
  const [menu, team] = await Promise.all([services(store.id), staff(store)])
  const service = menu.find((s) => s.id === serviceId)
  if (!service) return []
  const from = fromZonedTime(`${day}T00:00:00`, tz), to = new Date(from.getTime() + 36 * 3600000)
  const booked = await appointments(store.id, new Date(from.getTime() - 12 * 3600000), to)
  const who = staffId ? team.filter((s) => s.id === staffId) : team
  const r = rulesOf(store)
  const today = formatInTimeZone(new Date(), tz, "yyyy-MM-dd")
  const last = formatInTimeZone(new Date(Date.now() + r.ahead * 86400000), tz, "yyyy-MM-dd")
  if (day < today || day > last) return []
  return openTimes({ day, service, team: who, booked, tz, leadMin: r.notice * 60, gapMin: r.gap, closed: r.closed }).map((t) => ({ ...t, label: formatInTimeZone(new Date(t.at), tz, "h:mm a") }))
}

// The price she'll pay: VIPs see their price once they type their email.
export async function priceCheck(slug: string, serviceId: string, email: string) {
  const store = await storeBySlug(slug)
  if (!store) return null
  const service = (await services(store.id)).find((s) => s.id === serviceId)
  if (!service) return null
  const e = email.trim().toLowerCase()
  const known = e ? (await clients(store.id)).find((c) => c.email?.toLowerCase() === e) : null
  const tier = known ? statsFor(known, await allAppointments(store.id), store).tier : "New"
  return { price: priceFor(service, tier, store), tier, deposit: Math.min(service.deposit_cents, priceFor(service, tier, store)) }
}

type BookIn = { serviceId: string; at: string; staffId: string | null; name: string; email: string; phone: string; note: string; friend?: { name: string; email: string; phone: string } | null }

// Book it. With a deposit, the time is held for 15 minutes while she pays; without one, it's confirmed now.
export async function book(slug: string, b: BookIn): Promise<{ ok: true; done: string } | { ok: true; secret: string; account: string; appt: string } | { ok: false; error: string }> {
  const store = await storeBySlug(slug)
  if (!store) return { ok: false, error: "This store isn't taking bookings right now." }
  const name = b.name.trim().slice(0, 80), email = b.email.trim().toLowerCase().slice(0, 120), phone = b.phone.trim().slice(0, 40)
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Please add your name and email." }
  // She needs a way to reach them about the visit, so a phone number is required to book.
  if (phone.replace(/\D/g, "").length < 7) return { ok: false, error: "Please add your phone number." }
  const tz = tzOf(store)
  const [menu, team] = await Promise.all([services(store.id), staff(store)])
  const service = menu.find((s) => s.id === b.serviceId)
  if (!service) return { ok: false, error: "That service isn't available anymore." }
  const day = formatInTimeZone(new Date(b.at), tz, "yyyy-MM-dd")
  const open = await timesFor(slug, service.id, day, b.staffId)
  const slot = open.find((t) => t.at === b.at)
  if (!slot) return { ok: false, error: "Someone just took that time. Please pick another." }
  const db = createAdminClient()

  // The person booking: found by email, or added as a new client.
  const people = await clients(store.id)
  let booker = people.find((c) => c.email?.toLowerCase() === email)
  if (!booker) {
    const { data } = await db.from("store_clients").insert({ store_id: store.id, name, email, phone: phone || null }).select("*").maybeSingle()
    booker = data ?? undefined
  } else if (!booker.phone && phone) await db.from("store_clients").update({ phone }).eq("id", booker.id)
  if (!booker) return { ok: false, error: "Booking didn't go through. Please try again." }

  // Booking for a friend: the friend gets her own client page, marked as brought in by the booker.
  let clientId = booker.id
  const f = b.friend?.name?.trim() ? b.friend : null
  if (f) {
    const fe = f.email.trim().toLowerCase().slice(0, 120)
    const existing = fe ? people.find((c) => c.email?.toLowerCase() === fe) : null
    if (existing) clientId = existing.id
    else {
      const { data } = await db.from("store_clients").insert({ store_id: store.id, name: f.name.trim().slice(0, 80), email: fe || null, phone: f.phone.trim().slice(0, 40) || null, referred_by: booker.id }).select("id").maybeSingle()
      if (data) clientId = data.id
    }
  }
  const forClient = (await clients(store.id)).find((c) => c.id === clientId)!
  const tier = statsFor(forClient, await allAppointments(store.id), store).tier
  const price = priceFor(service, tier, store)
  const deposit = store.stripe_account_id ? Math.min(service.deposit_cents, price) : 0
  const start = new Date(slot.at)
  const row = {
    store_id: store.id, service_id: service.id, staff_id: slot.staffId, client_id: clientId, booked_by: f ? booker.id : null,
    service_name: service.name, starts_at: start.toISOString(), ends_at: new Date(start.getTime() + service.minutes * 60000).toISOString(),
    status: deposit ? "pending" : "confirmed", price_cents: price, deposit_cents: deposit, paid_cents: 0, source: "online",
    hold_until: deposit ? new Date(Date.now() + 15 * 60000).toISOString() : null, notes: b.note.trim().slice(0, 1000) || null,
  }
  const { data: appt } = await db.from("store_appointments").insert(row).select("*").maybeSingle()
  if (!appt) return { ok: false, error: "Booking didn't go through. Please try again." }
  const done = `/store/${slug}/book/done?a=${appt.id}`
  if (!deposit) {
    await tell(store, appt as Appointment, email, name)
    return { ok: true, done }
  }
  try {
    const session = await stripe().checkout.sessions.create({
      ui_mode: "elements",
      mode: "payment",
      customer_email: email,
      line_items: [{ price_data: { currency: "usd", unit_amount: deposit, product_data: { name: `Deposit · ${service.name}`, description: formatInTimeZone(start, tz, "EEEE, MMMM d 'at' h:mm a") } }, quantity: 1 }],
      return_url: `${await origin()}${done}&session_id={CHECKOUT_SESSION_ID}`,
      metadata: { store_id: store.id, appointment: appt.id },
    } as never, { stripeAccount: store.stripe_account_id! })
    await db.from("store_appointments").update({ stripe_session: (session as { id: string }).id }).eq("id", appt.id)
    return { ok: true, secret: (session as { client_secret: string }).client_secret, account: store.stripe_account_id!, appt: appt.id }
  } catch (e) {
    console.error("[book deposit]", e)
    await db.from("store_appointments").update({ status: "cancelled" }).eq("id", appt.id)
    return { ok: false, error: "Payment couldn't open. You haven't been charged. Please try again in a moment." }
  }
}

// Once the deposit is in: confirm it and tell both sides. Safe to call more than once.
export async function confirmDeposit(slug: string, apptId: string, sessionId: string) {
  const store = await storeBySlug(slug)
  if (!store?.stripe_account_id) return null
  const db = createAdminClient()
  const { data: a } = await db.from("store_appointments").select("*").eq("id", apptId).eq("store_id", store.id).maybeSingle()
  if (!a) return null
  if (a.status === "pending" && a.stripe_session === sessionId) {
    const cs = await stripe().checkout.sessions.retrieve(sessionId, {}, { stripeAccount: store.stripe_account_id }).catch(() => null)
    if (cs?.status === "complete" && cs.payment_status === "paid") {
      await db.from("store_appointments").update({ status: "confirmed", paid_cents: cs.amount_total ?? a.deposit_cents, hold_until: null }).eq("id", a.id)
      const c = a.client_id ? (await clients(store.id)).find((x) => x.id === a.client_id) : null
      await tell(store, { ...a, paid_cents: cs.amount_total ?? a.deposit_cents } as Appointment, cs.customer_details?.email ?? c?.email ?? "", c?.name ?? "")
      return { ...a, status: "confirmed" } as Appointment
    }
  }
  return a as Appointment
}

async function tell(store: NonNullable<Awaited<ReturnType<typeof storeBySlug>>>, a: Appointment, email: string, name: string) {
  const tz = tzOf(store)
  const when = formatInTimeZone(new Date(a.starts_at), tz, "EEEE, MMMM d 'at' h:mm a")
  const balance = Math.max(0, a.price_cents - a.paid_cents)
  const lines = [`${a.service_name}`, when, a.paid_cents ? `Deposit paid: ${usd(a.paid_cents)}. ${balance ? `${usd(balance)} at your visit.` : ""}` : `${usd(a.price_cents)}, paid at your visit.`]
  const reply = store.contact_email || store.owner_email || undefined
  const client = a.client_id ? (await clients(store.id)).find((x) => x.id === a.client_id) : null
  const here = placeFor(store, a.service_id)
  const where = placeLine(here, client?.phone)
  const note = here.note
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
  const whereHtml = where ? `<p><b>${where[0]}</b><br>${where[2] ? `<a href="${esc(where[2])}">${esc(where[1])}</a>` : esc(where[1])}${note ? `<br>${esc(note)}` : ""}</p>` : ""
  const whereText = where ? `\n\n${where[0]}: ${where[1]}${note ? `\n${note}` : ""}` : ""
  if (email) await sendEmail({ to: email, subject: `You're booked: ${a.service_name}, ${formatInTimeZone(new Date(a.starts_at), tz, "MMM d")}`, fromName: store.name, replyTo: reply, html: `<p>Hi ${name.split(" ")[0] || "there"},</p><p>You're booked with ${store.name}.</p><p><b>${lines[0]}</b><br>${lines[1]}<br>${lines[2]}</p>${whereHtml}<p>Need to change it? Just reply to this email.</p>`, text: `Hi ${name.split(" ")[0] || "there"},\n\nYou're booked with ${store.name}.\n\n${lines.join("\n")}${whereText}\n\nNeed to change it? Just reply to this email.` }).catch(() => false)
  const owner = store.contact_email || store.owner_email
  if (owner) await sendEmail({ to: owner, subject: `New booking: ${a.service_name}, ${formatInTimeZone(new Date(a.starts_at), tz, "EEE MMM d, h:mm a")}`, fromName: "Marvberry", html: `<p>${name || "A client"} booked <b>${a.service_name}</b> for ${when}.</p><p>${lines[2]}</p><p>It's on your schedule in Marvberry.</p>`, text: `${name || "A client"} booked ${a.service_name} for ${when}.\n${lines[2]}\nIt's on your schedule in Marvberry.` }).catch(() => false)
}


// Join a plan: her services as a subscription, charged on repeat through her own Stripe.
export async function joinPlan(slug: string, planId: string, name: string, email: string): Promise<{ ok: true; secret: string; account: string } | { ok: false; error: string }> {
  const store = await storeBySlug(slug)
  if (!store?.stripe_account_id) return { ok: false, error: "Memberships open soon." }
  const e = email.trim().toLowerCase()
  if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return { ok: false, error: "Please add your name and email." }
  const { plans: list } = await import("@/lib/booking")
  const plan = (await list(store.id)).find((p) => p.id === planId)
  if (!plan) return { ok: false, error: "That membership isn't available anymore." }
  const rec = plan.every === "week" ? { interval: "week" as const } : plan.every === "3month" ? { interval: "month" as const, interval_count: 3 } : plan.every === "year" ? { interval: "year" as const } : { interval: "month" as const }
  const db = createAdminClient()
  const people = await clients(store.id)
  if (!people.some((c) => c.email?.toLowerCase() === e)) await db.from("store_clients").insert({ store_id: store.id, name: name.trim().slice(0, 80), email: e })
  try {
    const session = await stripe().checkout.sessions.create({
      ui_mode: "elements", mode: "subscription", customer_email: e,
      line_items: [{ price_data: { currency: "usd", unit_amount: plan.price_cents, recurring: rec, product_data: { name: plan.name } }, quantity: 1 }],
      subscription_data: { metadata: { store_id: store.id, service_plan: plan.id, client_email: e } },
      return_url: `${await origin()}/store/${slug}/book/plan/${plan.id}?joined=1`,
    } as never, { stripeAccount: store.stripe_account_id })
    return { ok: true, secret: (session as { client_secret: string }).client_secret, account: store.stripe_account_id }
  } catch (err) {
    console.error("[join plan]", err)
    return { ok: false, error: "Payment couldn't open. You haven't been charged. Please try again in a moment." }
  }
}
