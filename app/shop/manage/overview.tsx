// The first thing a shop owner sees: how the shop is doing, then what's coming up.
import { formatInTimeZone } from "date-fns-tz"
import { stripe } from "@/lib/stripe"
import { storeProducts, storeSessions, usd, liveNow, type Store } from "@/lib/store"
import { goLive, endLive } from "@/app/admin/stores/actions"
import Community from "./community"

const card = "rounded-2xl bg-white/85 p-6 shadow-sm"
const TZ = "America/New_York"

export type Order = { id: string; when: Date; who: string; email: string; items: string; total: number; status: string; refunded?: boolean; ship?: boolean; address?: string; label?: string }

export async function recentOrders(store: Store, limit = 20): Promise<Order[] | null> {
  if (!store.stripe_account_id) return null
  try {
    const acct = { stripeAccount: store.stripe_account_id }
    const s = stripe()
    const shipTitles = new Set((await storeProducts(store.id, true)).filter((p) => p.stock != null || (p.variants?.length ?? 0) > 0).map((p) => p.title))
    const [list, refunds] = await Promise.all([s.checkout.sessions.list({ status: "complete", limit, expand: ["data.line_items"] }, acct), s.refunds.list({ limit: 100 }, acct).catch(() => ({ data: [] as { metadata?: Record<string, string> | null }[] }))])
    const refunded = new Set(refunds.data.map((r) => r.metadata?.order).filter(Boolean))
    return list.data.map((cs) => ({
      refunded: refunded.has(cs.id),
      id: cs.id,
      when: new Date(cs.created * 1000),
      who: cs.customer_details?.name || cs.customer_details?.email || "A customer",
      email: (cs.customer_details?.email ?? "").toLowerCase(),
      items: (cs.line_items?.data ?? []).map((l) => l.description).filter(Boolean).join(", ") || "—",
      total: cs.amount_total ?? 0,
      label: cs.metadata?.label_url || undefined,
      // Where to mail it, as the buyer typed it at checkout.
      address: (() => { const sd = (cs as unknown as { collected_information?: { shipping_details?: { name?: string; address?: Record<string, string | null> } } }).collected_information?.shipping_details; const a = sd?.address; return a ? [sd?.name, a.line1, a.line2, [a.city, a.state].filter(Boolean).join(", ") + (a.postal_code ? ` ${a.postal_code}` : "")].filter(Boolean).join(" · ") : undefined })(),
      // Everything sold here is delivered on the spot: downloads by link, memberships straight into the members' area.
      ship: (cs.line_items?.data ?? []).some((l) => shipTitles.has(l.description ?? "")),
      // Processing until the money has cleared, so nothing goes out early. Things she mails wait as Ready to ship until she marks them shipped.
      status: refunded.has(cs.id) ? "Refunded" : cs.payment_status === "unpaid" ? "Processing" : cs.metadata?.shipped ? "Shipped" : (cs.line_items?.data ?? []).some((l) => shipTitles.has(l.description ?? "")) ? "Ready to ship" : cs.mode === "subscription" ? "Member, active" : "Delivered",
    }))
  } catch (e) {
    console.error("[owner orders]", e)
    return []
  }
}

export default async function Overview({ store }: { store: Store }) {
  const [orders, sessions] = await Promise.all([recentOrders(store), storeSessions(store.id)])
  const now = Date.now()
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime()
  const thisMonth = (orders ?? []).filter((o) => o.when.getTime() >= monthStart)
  const upcoming = sessions.filter((s) => s.starts_at && new Date(s.starts_at).getTime() >= now - 3600000).slice(0, 6)
  const today = formatInTimeZone(new Date(), TZ, "EEEE, MMMM d")
  const live = liveNow(store)

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-6 pt-8">
      <h1 className="text-3xl font-semibold tracking-tight">Good to see you. Here&rsquo;s {today}.</h1>

      <section className={card}>
        {live ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="flex items-center gap-3 text-lg font-semibold"><span className="h-2.5 w-2.5 rounded-full bg-red-600" />You&rsquo;re live. Members see a Join button now.</p>
            <form action={endLive.bind(null, store.id)}><button className="rounded-full border border-neutral-900 px-5 py-2 text-sm">End live</button></form>
          </div>
        ) : (
          <form action={goLive.bind(null, store.id)} className="flex flex-wrap items-end gap-3">
            <label className="min-w-[260px] flex-1 text-sm text-neutral-600">Your Zoom link
              <input name="live_url" required defaultValue={store.live_url ?? upcoming.find((s) => s.zoom_url)?.zoom_url ?? ""} placeholder="https://zoom.us/j/…" className="mt-1 block w-full rounded-lg border border-neutral-300 px-3 py-2 text-neutral-900" />
            </label>
            <button className="rounded-full bg-neutral-900 px-6 py-2.5 text-sm font-medium text-white">Go live</button>
          </form>
        )}
      </section>

      <section className={card}>
        <h2 className="text-lg font-semibold">Your shop</h2>
        {orders === null ? (
          <p className="mt-2 text-sm text-neutral-600">Connect Stripe below and your sales show up here.</p>
        ) : (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div><p className="text-xs text-neutral-500">Orders this month</p><p className="text-3xl font-semibold">{thisMonth.length}</p></div>
              <div><p className="text-xs text-neutral-500">Sales this month</p><p className="text-3xl font-semibold">{usd(thisMonth.reduce((a, o) => a + o.total, 0))}</p></div>
              <div><p className="text-xs text-neutral-500">Waiting for you to process</p><p className="text-3xl font-semibold">0</p><p className="text-xs text-neutral-500">Downloads and memberships go out on their own.</p></div>
            </div>
            <div className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200">
              {orders.length === 0 && <p className="py-4 text-sm text-neutral-600">No orders yet. They&rsquo;ll appear here the moment someone buys.</p>}
              {orders.slice(0, 8).map((o) => (
                <div key={o.id} className="grid gap-1 py-3 text-sm sm:grid-cols-[120px_1fr_auto_120px] sm:items-center sm:gap-4">
                  <span className="text-neutral-500">{formatInTimeZone(o.when, TZ, "MMM d, h:mm a")}</span>
                  <span><b className="font-medium">{o.who}</b> · {o.items}</span>
                  <span>{usd(o.total)}</span>
                  <span className="text-neutral-600">{o.status}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <Community store={store} />

      <section className={card}>
        <h2 className="text-lg font-semibold">Coming up</h2>
        {upcoming.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-600">Nothing scheduled. Add a live session below and it shows here and in your members&rsquo; area.</p>
        ) : (
          <div className="mt-4 divide-y divide-neutral-200 border-y border-neutral-200">
            {upcoming.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <span><b className="font-medium">{s.title}</b>{s.details ? ` · ${s.details}` : ""}</span>
                <span className="text-neutral-600">{formatInTimeZone(new Date(s.starts_at!), TZ, "EEE, MMM d · h:mm a")} ET{s.zoom_url && <> · <a href={s.zoom_url} className="underline" target="_blank" rel="noreferrer">Zoom</a></>}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

// Carts someone started and didn't finish: Stripe lets the unfinished checkout expire after a day.
export async function abandonedCarts(store: Store): Promise<Order[] | null> {
  if (!store.stripe_account_id) return null
  const acct = { stripeAccount: store.stripe_account_id }
  try {
    // A checkout that was opened and never paid closes on its own after 24 hours: that's an unfinished cart.
    const [gone, paid] = await Promise.all([
      stripe().checkout.sessions.list({ status: "expired", limit: 60, expand: ["data.line_items", "data.payment_intent"] }, acct),
      stripe().checkout.sessions.list({ status: "complete", limit: 100 }, acct),
    ])
    // When each buyer last paid, so someone who came back and finished isn't counted as lost.
    const paidAt = new Map<string, number>()
    for (const cs of paid.data) { const e = (cs.customer_details?.email ?? "").toLowerCase(); if (e) paidAt.set(e, Math.max(paidAt.get(e) ?? 0, cs.created)) }
    const seen = new Set<string>()
    const out: Order[] = []
    // How many times each person opened checkout without paying.
    const keyOf = (cs: (typeof gone.data)[number]) => (cs.customer_details?.email ?? "").toLowerCase() || `anon-${cs.amount_total}-${Math.floor(cs.created / 3600)}`
    const tries = new Map<string, number>()
    for (const cs of gone.data) tries.set(keyOf(cs), (tries.get(keyOf(cs)) ?? 0) + 1)
    for (const cs of gone.data) {
      const email = (cs.customer_details?.email ?? "").toLowerCase()
      // One row per person: opening checkout twice isn't two lost carts.
      const who = keyOf(cs)
      if (seen.has(who)) continue
      seen.add(who)
      const n = tries.get(who) ?? 1
      const came = email && (paidAt.get(email) ?? 0) >= cs.created
      // If their bank turned the card down, say so: that's a buyer who tried to pay.
      const pi = typeof cs.payment_intent === "object" && cs.payment_intent ? cs.payment_intent : null
      const err = pi?.last_payment_error
      const why = err ? (err.decline_code ? err.decline_code.replace(/_/g, " ") : err.code ? err.code.replace(/_/g, " ") : "card refused") : ""
      out.push({
        id: cs.id,
        when: new Date(cs.created * 1000),
        who: cs.customer_details?.name || cs.customer_details?.email || "Someone who didn't leave an email",
        email,
        items: (cs.line_items?.data ?? []).map((l) => l.description).filter(Boolean).join(", ") || "—",
        total: cs.amount_total ?? 0,
        status: (came ? "Came back and paid" : why ? `Tried to pay: ${why}` : "Didn't finish") + (n > 1 ? ` · ${n} tries` : ""),
      })
    }
    return out.slice(0, 30)
  } catch (e) {
    console.error("[abandoned carts]", e)
    return []
  }
}
