// Booking home: her day at a glance, who's on, what's next, what came in, and the clients due back,
// because a booking tool should help her sell.
import Link from "next/link"
import { formatInTimeZone, fromZonedTime } from "date-fns-tz"
import { addDays } from "@/app/calendar/week-view"
import { ownerStore } from "../owner"
import Frame, { panel, hint, btn } from "../frame"
import { bookingTabs } from "../tabs"
import { staff, clients, allAppointments, statsFor, seatsOf, tzOf, initials, STAFF_TONES, DEFAULT_HOURS, counts } from "@/lib/booking"
import { usd } from "@/lib/store"
import Upgrade from "../team/upgrade"

export const dynamic = "force-dynamic"

export default async function BookingHome() {
  const store = await ownerStore()
  const tz = tzOf(store)
  const now = new Date()
  const today = formatInTimeZone(now, tz, "yyyy-MM-dd")
  const wd = Number(formatInTimeZone(now, tz, "i"))
  const monday = addDays(today, -(wd - 1))
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const [team, people, appts] = await Promise.all([staff(store), clients(store.id), allAppointments(store.id)])
  const keyOf = (iso: string) => formatInTimeZone(new Date(iso), tz, "yyyy-MM-dd")
  const clock = (iso: string) => formatInTimeZone(new Date(iso), tz, "h:mm a").replace(":00", "").toLowerCase()
  const live = appts.filter(counts)
  const todays = live.filter((a) => keyOf(a.starts_at) === today && a.status !== "no_show")
  const doneToday = todays.filter((a) => a.status === "done" || new Date(a.ends_at) < now).length
  const upcoming = live.filter((a) => new Date(a.starts_at) > now).sort((a, b) => a.starts_at.localeCompare(b.starts_at)).slice(0, 3)
  const onToday = team.filter((s) => (s.hours ?? DEFAULT_HOURS)[String(wd)])
  const weekStart = fromZonedTime(`${monday}T00:00:00`, tz).getTime()
  const weekMoney = week.map((k) => live.filter((a) => keyOf(a.starts_at) === k).reduce((n, a) => n + (a.status === "done" ? Math.max(a.paid_cents, a.price_cents) : a.paid_cents), 0))
  const weekTotal = weekMoney.reduce((a, b) => a + b, 0)
  const booked = week.map((k) => live.filter((a) => keyOf(a.starts_at) === k).length)
  const who = (id: string | null) => people.find((c) => c.id === id)
  const recent = [...appts].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5)
  // Due back: she usually comes every so often, it's been longer than that, and she has nothing booked.
  const dueBack = people.map((c) => ({ c, s: statsFor(c, appts, store) })).filter(({ s }) => s.last && s.everyDays && !s.next && Date.now() > new Date(s.last.starts_at).getTime() + s.everyDays * 86400000).sort((a, b) => b.s.spent - a.s.spent).slice(0, 5)
  const vips = people.filter((c) => statsFor(c, appts, store).tier === "VIP").length
  const hour = Number(formatInTimeZone(now, tz, "H"))
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
  const seats = seatsOf(store)
  void weekStart

  return (
    <Frame kicker="Booking" title="Home" tabs={bookingTabs("Home")} action={<Link href="/shop/manage/calendar?new=1" className={btn}>+ New booking</Link>}>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid content-start gap-6">
          <section className={panel + " py-8"}>
            <p className="m-0 text-[11px] uppercase tracking-[.2em] text-lxsoft">{formatInTimeZone(now, tz, "EEEE, MMMM d")}</p>
            <p className="m-0 mt-2 font-lux text-[40px] leading-tight text-lxink">{hello}.</p>
            <p className="m-0 mt-2 max-w-[560px] text-[15px] text-lxink">{todays.length ? `${todays.length} appointment${todays.length === 1 ? "" : "s"} today.${upcoming[0] && keyOf(upcoming[0].starts_at) === today ? ` Next is ${upcoming[0].service_name} at ${clock(upcoming[0].starts_at)}${who(upcoming[0].client_id) ? ` with ${who(upcoming[0].client_id)!.name}` : ""}.` : ""}` : "Nothing booked today. A good day to reach out to the clients who are due back."}</p>
          </section>

          <div className="grid gap-6 md:grid-cols-3">
            <section className={panel + " py-6"}>
              <div className="flex items-center justify-between"><p className="m-0 font-lux text-[20px] text-lxink">On today</p>{team.length >= seats ? <Upgrade seats={seats} plus /> : <Link href="/shop/manage/team?edit=new" aria-label="Add a team member" className="grid h-9 w-9 place-items-center rounded-full border border-[#CFCAC2] text-[18px] leading-none text-lxink no-underline hover:border-lxink">+</Link>}</div>
              <div className="mt-5 flex flex-wrap gap-4">
                {onToday.length === 0 && <p className={hint}>No one's working today.</p>}
                {onToday.map((s) => (
                  <div key={s.id} className="text-center">
                    <span className="mx-auto grid h-14 w-14 place-items-center rounded-full font-lux text-[19px] text-lxink" style={{ background: STAFF_TONES[team.indexOf(s) % STAFF_TONES.length] }}>{initials(s.name)}</span>
                    <p className="m-0 mt-2 text-[12.5px] text-lxink">{s.name.split(" ")[0]}</p>
                  </div>
                ))}
              </div>
            </section>
            <section className={panel + " py-6"}>
              <p className="m-0 font-lux text-[20px] text-lxink">Today</p>
              <p className="m-0 mt-4"><span className="font-lux text-[52px] leading-none text-lxink">{doneToday}</span><span className="font-lux text-[30px] text-lxsoft"> / {todays.length}</span></p>
              <p className="m-0 mt-1 text-[12.5px] text-lxsoft">done so far</p>
            </section>
            <section className={panel + " py-6"}>
              <div className="flex items-center justify-between"><p className="m-0 font-lux text-[20px] text-lxink">This week</p><Link href="/shop/manage/insights" className="text-lxsoft no-underline">→</Link></div>
              <p className="m-0 mt-2 font-lux text-[30px] leading-none text-lxink">{usd(weekTotal)}</p>
              <div className="mt-4 flex h-[54px] items-end gap-1.5">
                {weekMoney.map((v, i) => <span key={i} title={usd(v)} className={"flex-1 rounded-t-[4px] " + (week[i] === today ? "bg-lxink" : "bg-[#E6E3DE]")} style={{ height: `${Math.max(6, (v / Math.max(1, ...weekMoney)) * 100)}%` }} />)}
              </div>
              <div className="mt-1 flex gap-1.5 text-center text-[10px] text-lxsoft">{"MTWTFSS".split("").map((d, i) => <span key={i} className="flex-1">{d}</span>)}</div>
            </section>
          </div>

          <section className={panel + " py-6"}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><p className="m-0 font-lux text-[22px] text-lxink">Due back</p><span className="text-[12px] text-lxsoft">Your best chance at a booking this week</span></div>
            {dueBack.length === 0 && <p className={hint + " mt-3"}>When a client goes longer than usual between visits, she shows up here so you can invite her back.</p>}
            {dueBack.map(({ c, s }) => (
              <Link key={c.id} href={`/shop/manage/clients?c=${c.id}`} className="mt-3 flex items-center gap-4 border-t border-[#EEEBE6] pt-3 no-underline">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#F1EFEC] text-[12.5px] text-lxink">{initials(c.name)}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-[14.5px] text-lxink">{c.name} <span className="text-lxsoft">· {s.tier}</span></span><span className="block truncate text-[12.5px] text-lxsoft">Usually {s.favorite} · last in {formatInTimeZone(new Date(s.last!.starts_at), tz, "MMM d")}</span></span>
                <span className="font-lux text-[18px] text-lxink">{usd(s.spent)}</span>
              </Link>
            ))}
          </section>
        </div>

        <aside className="grid content-start gap-6">
          <section className={panel + " py-6"}>
            <p className="m-0 font-lux text-[22px] text-lxink">{formatInTimeZone(now, tz, "MMMM yyyy")}</p>
            <div className="mt-4 grid grid-cols-7 gap-1 text-center">
              {week.map((k, i) => (
                <Link key={k} href={`/shop/manage/calendar?v=day&d=${k}`} className={"rounded-[14px] py-2.5 no-underline " + (k === today ? "bg-lxink text-white" : "text-lxink hover:bg-[#F1EFEC]")}>
                  <span className={"block text-[11px] " + (k === today ? "text-white/70" : "text-lxsoft")}>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}</span>
                  <span className="block font-lux text-[22px] leading-tight">{Number(k.slice(8))}</span>
                  <span className={"mx-auto mt-1 block h-1 w-1 rounded-full " + (booked[i] ? (k === today ? "bg-white" : "bg-lxgold") : "bg-transparent")} />
                </Link>
              ))}
            </div>
          </section>
          <section className={panel + " py-6"}>
            <div className="flex items-center justify-between"><p className="m-0 font-lux text-[22px] text-lxink">Up next</p><Link href="/shop/manage/calendar" className="text-[12px] text-lxsoft no-underline">Schedule</Link></div>
            {upcoming.length === 0 && <p className={hint + " mt-3"}>Nothing coming up yet.</p>}
            {upcoming.map((a) => (
              <Link key={a.id} href={`/shop/manage/calendar?d=${keyOf(a.starts_at)}&a=${a.id}`} className="mt-3 block rounded-[16px] px-4 py-3.5 no-underline" style={{ background: STAFF_TONES[Math.max(0, team.findIndex((s) => s.id === a.staff_id)) % STAFF_TONES.length] }}>
                <div className="flex items-center justify-between"><span className="text-[14.5px] text-lxink">{a.service_name}</span><span className="rounded-full bg-lxink px-2.5 py-0.5 text-[11px] text-white">{keyOf(a.starts_at) === today ? clock(a.starts_at) : formatInTimeZone(new Date(a.starts_at), tz, "EEE h:mm a").replace(":00", "")}</span></div>
                <p className="m-0 mt-1 text-[12.5px] text-lxink/70">{who(a.client_id)?.name ?? "Walk-in"} · {usd(a.price_cents)}</p>
              </Link>
            ))}
          </section>
          <section className={panel + " py-6"}>
            <p className="m-0 font-lux text-[22px] text-lxink">Activity</p>
            {recent.length === 0 && <p className={hint + " mt-3"}>New bookings and payments show up here as they happen.</p>}
            {recent.map((a) => (
              <div key={a.id} className="mt-3 flex items-start gap-3 border-t border-[#EEEBE6] pt-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#F1EFEC] text-[12px] text-lxink">{a.paid_cents ? "$" : initials(who(a.client_id)?.name ?? "?")}</span>
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-[13.5px] text-lxink">{who(a.client_id)?.name ?? "Someone"} {a.source === "online" ? "booked" : "was booked for"} {a.service_name}{a.paid_cents ? `, paid ${usd(a.paid_cents)}` : ""}.</p>
                  <p className="m-0 text-[11.5px] text-lxsoft">{formatInTimeZone(new Date(a.created_at), tz, "MMM d, h:mm a")}</p>
                </div>
              </div>
            ))}
          </section>
          <Link href="/shop/manage/clients?f=VIP" className="block rounded-[22px] bg-lxink px-7 py-6 text-white no-underline">
            <p className="m-0 text-[12px] uppercase tracking-[.18em] text-white/60">Your VIPs</p>
            <p className="m-0 mt-2 font-lux text-[44px] leading-none">{vips}</p>
            <p className="m-0 mt-2 text-[13px] text-white/70">Give them first pick of times and their own prices.</p>
          </Link>
        </aside>
      </div>
    </Frame>
  )
}
