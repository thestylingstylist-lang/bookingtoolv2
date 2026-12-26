// Insights: what came in, from whom, for what, and who's growing her business. Last 7 days, 30 days or 12 months,
// each next to the period before it.
import Link from "next/link"
import { formatInTimeZone } from "date-fns-tz"
import { ownerStore } from "../owner"
import Frame, { panel, hint } from "../frame"
import { bookingTabs } from "../tabs"
import { staff, clients, allAppointments, statsFor, broughtIn, supplyBuys, tzOf, initials, STAFF_TONES, type Appointment } from "@/lib/booking"
import { usd } from "@/lib/store"

export const dynamic = "force-dynamic"

const value = (a: Appointment) => (a.status === "done" ? Math.max(a.paid_cents, a.price_cents) : a.paid_cents)

export default async function Insights({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  const store = await ownerStore()
  const tz = tzOf(store)
  const r = (await searchParams).r === "7" ? 7 : (await searchParams).r === "365" ? 365 : 30
  const [team, people, appts, buys] = await Promise.all([staff(store, true), clients(store.id), allAppointments(store.id), supplyBuys(store.id)])
  const now = Date.now()
  const DAY = 86400000
  const inRange = (a: Appointment, from: number, to: number) => { const t = new Date(a.starts_at).getTime(); return t >= from && t < to && a.status !== "cancelled" && a.status !== "pending" }
  const cur = appts.filter((a) => inRange(a, now - r * DAY, now))
  const prev = appts.filter((a) => inRange(a, now - 2 * r * DAY, now - r * DAY))
  const sum = (l: Appointment[]) => l.reduce((n, a) => n + value(a), 0)
  const seen = (l: Appointment[]) => new Set(l.filter((a) => a.status !== "no_show" && a.client_id).map((a) => a.client_id)).size
  const avg = (l: Appointment[]) => { const done = l.filter((a) => value(a) > 0); return done.length ? Math.round(sum(done) / done.length) : 0 }
  const delta = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null)
  const cards = [
    { k: "Money in", v: usd(sum(cur)), d: delta(sum(cur), sum(prev)) },
    { k: "Clients seen", v: String(seen(cur)), d: delta(seen(cur), seen(prev)) },
    { k: "Appointments", v: String(cur.filter((a) => a.status !== "no_show").length), d: delta(cur.length, prev.length) },
    { k: "Average visit", v: usd(avg(cur)), d: delta(avg(cur), avg(prev)) },
  ]
  const spent = buys.filter((b) => new Date(b.bought_at).getTime() >= now - r * DAY).reduce((n, b) => n + b.total_cents, 0)
  // Bars: by day for 7 and 30 days, by month for 12 months.
  const buckets = r === 365
    ? Array.from({ length: 12 }, (_, i) => { const d = new Date(now); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 11 + i); const k = formatInTimeZone(d, tz, "yyyy-MM"); return { k, label: formatInTimeZone(d, tz, "MMM"), v: sum(cur.filter((a) => formatInTimeZone(new Date(a.starts_at), tz, "yyyy-MM") === k)) } })
    : Array.from({ length: r }, (_, i) => { const d = new Date(now - (r - 1 - i) * DAY); const k = formatInTimeZone(d, tz, "yyyy-MM-dd"); return { k, label: r === 7 ? formatInTimeZone(d, tz, "EEE") : formatInTimeZone(d, tz, "d"), v: sum(cur.filter((a) => formatInTimeZone(new Date(a.starts_at), tz, "yyyy-MM-dd") === k)) } })
  const top = Math.max(1, ...buckets.map((b) => b.v))
  const best = buckets.reduce((m, b) => (b.v > m.v ? b : m), buckets[0])
  const bySvc = new Map<string, { n: number; v: number }>()
  for (const a of cur) { const s = bySvc.get(a.service_name) ?? { n: 0, v: 0 }; s.n++; s.v += value(a); bySvc.set(a.service_name, s) }
  const svcs = [...bySvc.entries()].sort((a, b) => b[1].v - a[1].v).slice(0, 5)
  const svcTop = Math.max(1, ...svcs.map(([, s]) => s.v))
  const board = team.map((s, i) => ({ s, i, n: cur.filter((a) => a.staff_id === s.id && a.status === "done").length, v: sum(cur.filter((a) => a.staff_id === s.id)) })).sort((a, b) => b.v - a.v)
  const rows = people.map((c) => ({ c, st: statsFor(c, appts, store), b: broughtIn(c, people, appts, store) }))
  const ltv = [...rows].sort((a, b) => b.st.spent - a.st.spent).slice(0, 5)
  const growers = rows.filter((x) => x.b.count).sort((a, b) => b.b.value - a.b.value || b.b.count - a.b.count).slice(0, 5)
  const newClients = people.filter((c) => new Date(c.created_at).getTime() >= now - r * DAY).length
  const returning = rows.filter((x) => x.st.visits > 1).length
  const tiers = { VIP: rows.filter((x) => x.st.tier === "VIP").length, Regular: rows.filter((x) => x.st.tier === "Regular").length, New: rows.filter((x) => x.st.tier === "New").length }

  return (
    <Frame kicker="Booking" title="Insights" tabs={bookingTabs("Insights")} pills={[
      { href: "?r=7", label: "7 days", on: r === 7 },
      { href: "?r=30", label: "30 days", on: r === 30 },
      { href: "?r=365", label: "12 months", on: r === 365 },
    ]}>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <section key={c.k} className={panel + " py-6"}>
            <div className="flex items-center justify-between"><p className="m-0 text-[12.5px] text-lxsoft">{c.k}</p>{c.d != null && <span className={"rounded-full px-2.5 py-0.5 text-[11.5px] " + (c.d >= 0 ? "bg-[#DDF5B5] text-lxink" : "bg-[#F8D2BE] text-lxink")}>{c.d >= 0 ? "↑" : "↓"} {Math.abs(c.d)}%</span>}</div>
            <p className="m-0 mt-3 font-lux text-[36px] leading-none text-lxink">{c.v}</p>
          </section>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <section className={panel + " py-7"}>
          <p className="m-0 font-lux text-[24px] text-lxink">Money in</p>
          <p className={hint}>{best?.v ? `Best ${r === 365 ? "month" : "day"}: ${best.label}, ${usd(best.v)}` : "Your money in shows here as appointments are done and paid."}</p>
          <div className="mt-6 flex h-[240px] items-end gap-[3px] sm:gap-1.5">
            {buckets.map((b) => (
              <div key={b.k} className="group relative flex h-full flex-1 flex-col justify-end">
                <span className={"block rounded-t-[6px] " + (b === best && b.v ? "bg-lxink" : "bg-[#E6E3DE]")} style={{ height: `${Math.max(2, (b.v / top) * 100)}%` }} />
                {b.v > 0 && <span className="pointer-events-none absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-full bg-lxink px-2 py-0.5 text-[11px] text-white group-hover:block">{usd(b.v)}</span>}
              </div>
            ))}
          </div>
          <div className="mt-2 flex gap-[3px] text-center text-[10.5px] text-lxsoft sm:gap-1.5">{buckets.map((b, i) => <span key={b.k} className="flex-1">{r !== 30 || i % 5 === 0 ? b.label : ""}</span>)}</div>
        </section>
        <section className={panel + " py-7"}>
          <p className="m-0 font-lux text-[24px] text-lxink">Top services</p>
          {svcs.length === 0 && <p className={hint + " mt-3"}>Nothing yet in this period.</p>}
          {svcs.map(([name, s]) => (
            <div key={name} className="mt-5">
              <div className="flex justify-between text-[14px] text-lxink"><span>{name} <span className="text-lxsoft">· {s.n}</span></span><span>{usd(s.v)}</span></div>
              <span className="mt-2 block h-1.5 rounded-full bg-[#F1EFEC]"><span className="block h-full rounded-full bg-lxink" style={{ width: `${(s.v / svcTop) * 100}%` }} /></span>
            </div>
          ))}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className={panel + " py-7"}>
          <p className="m-0 font-lux text-[24px] text-lxink">Team</p>
          {board.map(({ s, i, n, v }) => (
            <div key={s.id} className="mt-4 flex items-center gap-3 border-t border-[#EEEBE6] pt-4">
              <span className="grid h-10 w-10 place-items-center rounded-full text-[12.5px] text-lxink" style={{ background: STAFF_TONES[i % STAFF_TONES.length] }}>{initials(s.name)}</span>
              <span className="flex-1"><span className="block text-[14.5px] text-lxink">{s.name}</span><span className="block text-[12px] text-lxsoft">{n} done</span></span>
              <span className="font-lux text-[20px] text-lxink">{usd(v)}</span>
            </div>
          ))}
        </section>
        <section className={panel + " py-7"}>
          <p className="m-0 font-lux text-[24px] text-lxink">Most valuable clients</p>
          <p className={hint}>Everything they've spent with you.</p>
          {ltv.filter((x) => x.st.spent).length === 0 && <p className={hint + " mt-3"}>Lifetime value shows here once clients have visits.</p>}
          {ltv.filter((x) => x.st.spent).map(({ c, st }) => (
            <Link key={c.id} href={`/shop/manage/clients?c=${c.id}`} className="mt-4 flex items-center gap-3 border-t border-[#EEEBE6] pt-4 no-underline">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#F1EFEC] text-[12.5px] text-lxink">{initials(c.name)}</span>
              <span className="flex-1"><span className="block text-[14.5px] text-lxink">{c.name}</span><span className="block text-[12px] text-lxsoft">{st.tier} · {st.visits} visits{st.favorite ? ` · ${st.favorite}` : ""}</span></span>
              <span className="font-lux text-[20px] text-lxink">{usd(st.spent)}</span>
            </Link>
          ))}
        </section>
        <section className={panel + " py-7"}>
          <p className="m-0 font-lux text-[24px] text-lxink">Who's growing your business</p>
          <p className={hint}>Clients who brought someone in, and what those people have spent.</p>
          {growers.length === 0 && <p className={hint + " mt-3"}>When a client brings a friend, note it when you book the friend in and they'll show here.</p>}
          {growers.map(({ c, b }) => (
            <Link key={c.id} href={`/shop/manage/clients?c=${c.id}`} className="mt-4 flex items-center gap-3 border-t border-[#EEEBE6] pt-4 no-underline">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#E9D8CF] text-[12.5px] text-lxink">{initials(c.name)}</span>
              <span className="flex-1"><span className="block text-[14.5px] text-lxink">{c.name}</span><span className="block text-[12px] text-lxsoft">Brought {b.count} {b.count === 1 ? "person" : "people"}</span></span>
              <span className="font-lux text-[20px] text-lxink">{usd(b.value)}</span>
            </Link>
          ))}
        </section>
      </div>

      <section className={panel + " grid gap-6 py-7 sm:grid-cols-4 xl:grid-cols-7"}>
        {[["Spent on inventory", usd(spent)], ["Kept after inventory", usd(sum(cur) - spent)], ["New clients", newClients], ["Came back more than once", returning], ["VIPs", tiers.VIP], ["Regulars", tiers.Regular], ["No shows", cur.filter((a) => a.status === "no_show").length]].map(([k, v]) => (
          <div key={k as string}><p className="m-0 font-lux text-[32px] leading-none text-lxink">{v}</p><p className="m-0 mt-1 text-[12px] text-lxsoft">{k}</p></div>
        ))}
      </section>
    </Frame>
  )
}
