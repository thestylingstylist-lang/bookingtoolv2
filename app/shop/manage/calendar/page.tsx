// Her schedule: week, day or month. Appointments by team member, a line for now, a small month to jump around,
// and a side panel to book someone in or change an appointment.
import Link from "next/link"
import { formatInTimeZone, fromZonedTime } from "date-fns-tz"
import { addDays } from "@/app/calendar/week-view"
import { ownerStore } from "../owner"
import Frame, { panel, btn } from "../frame"
import { bookingTabs } from "../tabs"
import { staff, services, appointments, clients, allAppointments, statsFor, priceFor, tzOf, mins, initials, STAFF_TONES, STATUS_WORD, DEFAULT_HOURS, type Appointment } from "@/lib/booking"
import { storeSessions, usd } from "@/lib/store"
import { saveAppointment, setStatus, markPaid } from "../booking/actions"
import SaveButton from "@/app/save-button"

export const dynamic = "force-dynamic"

const HOUR = 60
const field = "w-full rounded-[12px] border border-[#E3DFD9] bg-white px-3.5 py-2.5 text-[14px] text-lxink"
const lab = "grid gap-1.5 text-[12px] text-lxsoft"
const W = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

type Q = { v?: string; d?: string; s?: string; a?: string; new?: string; t?: string; client?: string }

export default async function Schedule({ searchParams }: { searchParams: Promise<Q> }) {
  const store = await ownerStore()
  const q = await searchParams
  const tz = tzOf(store)
  const now = new Date()
  const today = formatInTimeZone(now, tz, "yyyy-MM-dd")
  const day = q.d && /^\d{4}-\d{2}-\d{2}$/.test(q.d) ? q.d : today
  const view = q.v === "day" ? "day" : q.v === "month" ? "month" : "week"
  const wd = (k: string) => Number(formatInTimeZone(new Date(`${k}T12:00:00Z`), "UTC", "i"))
  const monday = addDays(day, -(wd(day) - 1))
  const monthStart = `${day.slice(0, 7)}-01`
  const gridStart = addDays(monthStart, -(wd(monthStart) - 1))
  const from = view === "month" ? gridStart : view === "day" ? day : monday
  const span = view === "month" ? 42 : view === "day" ? 1 : 7
  const days = Array.from({ length: span }, (_, i) => addDays(from, i))

  const [team, menu, list, people, history, sessions] = await Promise.all([
    staff(store), services(store.id), appointments(store.id, fromZonedTime(`${days[0]}T00:00:00`, tz), fromZonedTime(`${addDays(days[days.length - 1], 1)}T00:00:00`, tz)),
    clients(store.id), allAppointments(store.id), storeSessions(store.id),
  ])
  const picked = (q.s ?? "").split(",").filter((id) => team.some((s) => s.id === id))
  const onTeam = (id: string | null) => !picked.length || (id ? picked.includes(id) : true)
  const shown = list.filter((a) => a.status !== "cancelled" && onTeam(a.staff_id))
  const tone = (id: string | null) => STAFF_TONES[Math.max(0, team.findIndex((s) => s.id === id)) % STAFF_TONES.length]
  const who = (id: string | null) => people.find((c) => c.id === id)
  const keyOf = (iso: string) => formatInTimeZone(new Date(iso), tz, "yyyy-MM-dd")
  const hourOf = (iso: string) => Number(formatInTimeZone(new Date(iso), tz, "H")) + Number(formatInTimeZone(new Date(iso), tz, "m")) / 60
  const clock = (iso: string) => formatInTimeZone(new Date(iso), tz, "h:mm a").replace(":00", "").toLowerCase()

  // The hours down the side: the team's working day, stretched for anything booked outside it.
  const opens = team.flatMap((s) => Object.values(s.hours ?? DEFAULT_HOURS))
  let first = Math.min(9, ...opens.map((h) => parseInt(h[0])))
  let last = Math.max(18, ...opens.map((h) => Math.ceil(parseInt(h[1]) + (h[1].endsWith("30") ? 0.5 : 0))))
  for (const a of shown) { first = Math.min(first, Math.floor(hourOf(a.starts_at))); last = Math.max(last, Math.ceil(hourOf(a.ends_at)) || 24) }
  const hours = Array.from({ length: last - first }, (_, i) => first + i)

  const qs = (p: Partial<Q>) => {
    const m = { v: view, d: day, s: q.s, ...p }
    return "?" + Object.entries(m).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join("&")
  }
  const step = view === "month" ? 0 : view === "day" ? 1 : 7
  const prev = view === "month" ? addDays(monthStart, -1).slice(0, 7) + "-01" : addDays(day, -step)
  const next = view === "month" ? addDays(addDays(monthStart, 32).slice(0, 7) + "-01", 0) : addDays(day, step)
  const title = view === "month" ? formatInTimeZone(new Date(`${monthStart}T12:00:00Z`), "UTC", "MMMM yyyy") : view === "day" ? formatInTimeZone(new Date(`${day}T12:00:00Z`), "UTC", "EEEE, MMMM d") : `${formatInTimeZone(new Date(`${monday}T12:00:00Z`), "UTC", "MMM d")} – ${formatInTimeZone(new Date(`${addDays(monday, 6)}T12:00:00Z`), "UTC", "MMM d")}`
  const back = `/shop/manage/calendar${qs({ a: undefined, new: undefined, t: undefined })}`
  const open = q.a ? history.find((a) => a.id === q.a) ?? list.find((a) => a.id === q.a) : null

  const block = (a: Appointment, compact = false) => {
    const c = who(a.client_id)
    const top = (hourOf(a.starts_at) - first) * HOUR
    const h = Math.max(26, (new Date(a.ends_at).getTime() - new Date(a.starts_at).getTime()) / 3600000 * HOUR - 3)
    return (
      <Link key={a.id} href={qs({ a: a.id })} className="absolute inset-x-1 overflow-hidden rounded-[10px] px-2.5 py-1.5 text-lxink no-underline" style={{ top, height: h, background: tone(a.staff_id), opacity: a.status === "no_show" ? 0.55 : 1, border: a.status === "pending" ? "1px dashed #8a857d" : "none" }}>
        <p className="m-0 truncate text-[12.5px] font-medium">{a.service_name}</p>
        {h > 34 && <p className="m-0 truncate text-[11.5px] text-lxink/70">{clock(a.starts_at)}{c ? ` · ${c.name}` : ""}</p>}
        {h > 58 && !compact && <p className="m-0 mt-1 inline-block rounded-full bg-white/70 px-2 py-px text-[10.5px]">{STATUS_WORD[a.status]}</p>}
      </Link>
    )
  }

  const nowTop = (Number(formatInTimeZone(now, tz, "H")) + Number(formatInTimeZone(now, tz, "m")) / 60 - first) * HOUR
  const cols = view === "day" ? [day] : days

  // The small month on the left, with a dot on days that have appointments.
  const mStart = `${day.slice(0, 7)}-01`
  const mGrid = Array.from({ length: 42 }, (_, i) => addDays(addDays(mStart, -(wd(mStart) - 1)), i))
  const busy = new Set(history.filter((a) => a.status !== "cancelled").map((a) => keyOf(a.starts_at)))

  return (
    <Frame kicker="Booking" title="Schedule" tabs={bookingTabs("Schedule")} pills={[
      { href: qs({ v: "week" }), label: "Week", on: view === "week" },
      { href: qs({ v: "day" }), label: "Day", on: view === "day" },
      { href: qs({ v: "month" }), label: "Month", on: view === "month" },
    ]} action={<Link href={qs({ new: "1" })} className={btn}>+ New booking</Link>}>
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="grid content-start gap-6">
          <div className={panel + " py-5"}>
            <div className="flex items-center justify-between">
              <p className="m-0 font-lux text-[20px] text-lxink">{formatInTimeZone(new Date(`${mStart}T12:00:00Z`), "UTC", "MMMM yyyy")}</p>
              <div className="flex gap-1 text-[16px]">
                <Link href={qs({ d: addDays(mStart, -1).slice(0, 7) + "-01" })} aria-label="Last month" className="px-1.5 text-lxsoft no-underline hover:text-lxink">‹</Link>
                <Link href={qs({ d: addDays(mStart, 32).slice(0, 7) + "-01" })} aria-label="Next month" className="px-1.5 text-lxsoft no-underline hover:text-lxink">›</Link>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-7 text-center text-[11px] text-lxsoft">{W.map((w) => <span key={w}>{w[0]}</span>)}</div>
            <div className="mt-1 grid grid-cols-7 gap-y-1 text-center">
              {mGrid.map((k) => (
                <Link key={k} href={qs({ d: k })} className={"relative mx-auto grid h-8 w-8 place-items-center rounded-full text-[12.5px] no-underline " + (k === day ? "bg-lxink text-white" : k === today ? "text-lxink ring-1 ring-lxink" : k.slice(0, 7) === mStart.slice(0, 7) ? "text-lxink hover:bg-[#F1EFEC]" : "text-lxsoft/50")}>
                  {Number(k.slice(8))}
                  {busy.has(k) && k !== day && <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-lxgold" />}
                </Link>
              ))}
            </div>
          </div>
          <div className={panel + " py-5"}>
            <div className="flex items-center justify-between"><p className="m-0 font-lux text-[20px] text-lxink">Team</p>{picked.length > 0 && <Link href={qs({ s: undefined })} className="text-[11px] uppercase tracking-[.14em] text-lxsoft no-underline">Show all</Link>}</div>
            {team.map((s, i) => {
              const on = !picked.length || picked.includes(s.id)
              const toggled = picked.length ? (picked.includes(s.id) ? picked.filter((x) => x !== s.id) : [...picked, s.id]) : [s.id]
              return (
                <Link key={s.id} href={qs({ s: toggled.join(",") || undefined })} className="mt-3 flex items-center gap-3 no-underline">
                  <span className="grid h-9 w-9 place-items-center rounded-full text-[12px] text-lxink" style={{ background: STAFF_TONES[i % STAFF_TONES.length], opacity: on ? 1 : 0.4 }}>{initials(s.name)}</span>
                  <span className={"flex-1 text-[14px] " + (on ? "text-lxink" : "text-lxsoft")}>{s.name}</span>
                  <span className={"grid h-4 w-4 place-items-center border text-[10px] " + (on ? "border-lxink bg-lxink text-white" : "border-[#CFCAC2]")}>{on ? "✓" : ""}</span>
                </Link>
              )
            })}
          </div>
        </aside>

        <section className={panel + " overflow-hidden px-0 py-0 sm:px-0"}>
          <div className="flex items-center justify-between border-b border-[#EEEBE6] px-5 py-4">
            <p className="m-0 font-lux text-[22px] text-lxink">{title}</p>
            <div className="flex items-center gap-2 text-[13px]">
              <Link href={qs({ d: prev })} className="rounded-full border border-[#E3DFD9] px-3 py-1 text-lxink no-underline">‹</Link>
              <Link href={qs({ d: today })} className="rounded-full border border-[#E3DFD9] px-3 py-1 text-lxink no-underline">Today</Link>
              <Link href={qs({ d: next })} className="rounded-full border border-[#E3DFD9] px-3 py-1 text-lxink no-underline">›</Link>
            </div>
          </div>

          {view === "month" ? (
            <div className="grid grid-cols-7">
              {W.map((w) => <p key={w} className="m-0 border-b border-[#EEEBE6] py-2 text-center text-[11px] uppercase tracking-[.14em] text-lxsoft">{w}</p>)}
              {days.map((k) => {
                const mine = shown.filter((a) => keyOf(a.starts_at) === k)
                return (
                  <div key={k} className={"min-h-[104px] border-b border-r border-[#EEEBE6] p-1.5 " + (k.slice(0, 7) === monthStart.slice(0, 7) ? "" : "bg-[#FAF9F7]")}>
                    <Link href={qs({ v: "day", d: k })} className={"inline-grid h-6 w-6 place-items-center rounded-full text-[12px] no-underline " + (k === today ? "bg-lxink text-white" : "text-lxink")}>{Number(k.slice(8))}</Link>
                    {mine.slice(0, 3).map((a) => <Link key={a.id} href={qs({ a: a.id })} className="mt-1 block truncate rounded-[6px] px-1.5 py-0.5 text-[11px] text-lxink no-underline" style={{ background: tone(a.staff_id) }}>{clock(a.starts_at)} {a.service_name}</Link>)}
                    {mine.length > 3 && <Link href={qs({ v: "day", d: k })} className="mt-1 block text-[11px] text-lxsoft no-underline">+{mine.length - 3} more</Link>}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="grid min-w-[720px]" style={{ gridTemplateColumns: `56px repeat(${cols.length}, minmax(0,1fr))` }}>
                <span />
                {cols.map((k) => (
                  <div key={k} className={"border-b border-[#EEEBE6] py-3 text-center " + (k === today ? "border-b-2 border-b-lxink" : "")}>
                    <p className="m-0 text-[11px] uppercase tracking-[.14em] text-lxsoft">{W[wd(k) - 1]}</p>
                    <p className="m-0 font-lux text-[26px] leading-none text-lxink">{Number(k.slice(8))}</p>
                  </div>
                ))}
                <div className="relative" style={{ height: hours.length * HOUR }}>
                  {hours.map((h, i) => <span key={h} className="absolute right-2 text-[11px] text-lxsoft" style={{ top: i * HOUR - 7 }}>{i === 0 ? "" : `${((h + 11) % 12) + 1}${h < 12 ? "am" : "pm"}`}</span>)}
                </div>
                {cols.map((k) => (
                  <div key={k} className="relative border-l border-[#EEEBE6]" style={{ height: hours.length * HOUR }}>
                    {hours.map((h, i) => <Link key={h} href={qs({ new: "1", d: k, t: `${String(h).padStart(2, "0")}:00` })} aria-label={`Book ${k} ${h}:00`} className="absolute inset-x-0 border-t border-[#F1EFEC] hover:bg-[#FAF9F7]" style={{ top: i * HOUR, height: HOUR }} />)}
                    {shown.filter((a) => keyOf(a.starts_at) === k).map((a) => block(a, view === "week"))}
                    {sessions.filter((s) => s.starts_at && keyOf(s.starts_at) === k).map((s) => (
                      <Link key={s.id} href="/shop/manage/sessions" className="absolute inset-x-1 overflow-hidden rounded-[10px] border border-[#CFCAC2] bg-white px-2.5 py-1.5 text-[12px] text-lxink no-underline" style={{ top: (hourOf(s.starts_at!) - first) * HOUR, height: HOUR - 3 }}>{s.title}<span className="block text-[11px] text-lxsoft">Live session</span></Link>
                    ))}
                    {k === today && nowTop > 0 && nowTop < hours.length * HOUR && <span aria-hidden className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-[#B4553D]" style={{ top: nowTop }}><span className="absolute -left-1 -top-[4px] h-2 w-2 rounded-full bg-[#B4553D]" /></span>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {(q.new || open) && (
        <div className="fixed inset-0 z-[60] flex justify-end bg-[rgba(24,20,16,.35)]">
          <Link href={back} aria-label="Close" className="flex-1" />
          <div className="h-full w-full max-w-[460px] overflow-y-auto bg-[#FBFAF8] px-7 py-7">
            <div className="flex items-center justify-between"><p className="m-0 text-[11px] uppercase tracking-[.2em] text-lxsoft">{open ? STATUS_WORD[open.status] : "New booking"}</p><Link href={back} aria-label="Close" className="text-[20px] leading-none text-lxsoft no-underline">×</Link></div>
            {open && (() => {
              const c = who(open.client_id)
              const st = c ? statsFor(c, history, store) : null
              const staffer = team.find((s) => s.id === open.staff_id)
              return (
                <div className="mt-3">
                  <p className="m-0 font-lux text-[32px] leading-tight text-lxink">{open.service_name}</p>
                  <p className="m-0 mt-1 text-[14px] text-lxink">{formatInTimeZone(new Date(open.starts_at), tz, "EEEE, MMMM d")} · {clock(open.starts_at)} to {clock(open.ends_at)}</p>
                  {staffer && <p className="m-0 mt-1 text-[13px] text-lxsoft">with {staffer.name}</p>}
                  {c && (
                    <Link href={`/shop/manage/clients?c=${c.id}`} className="mt-5 flex items-center gap-3 border-y border-[#E3DFD9] py-4 no-underline">
                      <span className="grid h-11 w-11 place-items-center rounded-full bg-[#E9D8CF] text-[13px] text-lxink">{initials(c.name)}</span>
                      <span className="flex-1"><span className="block text-[15px] text-lxink">{c.name}</span><span className="block text-[12.5px] text-lxsoft">{st!.tier} · {st!.visits} visits · {usd(st!.spent)} lifetime</span></span>
                      <span className="text-lxsoft">›</span>
                    </Link>
                  )}
                  <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                    <div><p className="m-0 font-lux text-[22px] text-lxink">{usd(open.price_cents)}</p><p className="m-0 text-[11px] uppercase tracking-[.12em] text-lxsoft">Price</p></div>
                    <div><p className="m-0 font-lux text-[22px] text-lxink">{usd(open.deposit_cents)}</p><p className="m-0 text-[11px] uppercase tracking-[.12em] text-lxsoft">Deposit</p></div>
                    <div><p className="m-0 font-lux text-[22px] text-lxink">{usd(open.paid_cents)}</p><p className="m-0 text-[11px] uppercase tracking-[.12em] text-lxsoft">Paid</p></div>
                  </div>
                  {open.notes && <p className="m-0 mt-5 whitespace-pre-wrap text-[14px] text-lxink">{open.notes}</p>}
                  {open.status !== "done" && open.status !== "cancelled" && (
                    <form action={markPaid.bind(null, open.id)} className="mt-6 flex items-end gap-3">
                      <input type="hidden" name="back" value={back} />
                      <label className={lab + " flex-1"}>Paid in total<input name="paid" inputMode="decimal" defaultValue={(Math.max(open.price_cents, open.paid_cents) / 100).toString()} className={field} /></label>
                      <SaveButton className={btn}>Mark done</SaveButton>
                    </form>
                  )}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {(["confirmed", "no_show", "cancelled"] as const).filter((s) => s !== open.status).map((s) => (
                      <form key={s} action={setStatus.bind(null, open.id, s, back)}><button className="rounded-full border border-[#CFCAC2] px-4 py-2 text-[12.5px] text-lxink hover:border-lxink">{s === "confirmed" ? "Confirmed" : s === "no_show" ? "No show" : "Cancel it"}</button></form>
                    ))}
                  </div>
                </div>
              )
            })()}
            {q.new && !open && (
              <form action={saveAppointment.bind(null, null)} className="mt-3 grid gap-4">
                <p className="m-0 font-lux text-[30px] leading-tight text-lxink">Book someone in</p>
                <input type="hidden" name="back" value={`/shop/manage/calendar${qs({ new: undefined, t: undefined })}`} />
                <label className={lab}>Service
                  <select name="service" required className={field} defaultValue="">
                    <option value="" disabled>Choose a service</option>
                    {menu.map((s) => <option key={s.id} value={s.id}>{s.name} · {mins(s.minutes)} · {usd(s.price_cents)}{priceFor(s, "VIP", store) !== s.price_cents ? ` (VIP ${usd(priceFor(s, "VIP", store))})` : ""}</option>)}
                  </select>
                </label>
                {menu.length === 0 && <p className="m-0 text-[13px] text-lxsoft">Add your services first, on <Link href="/shop/manage/services" className="underline">Services</Link>.</p>}
                <div className="grid grid-cols-2 gap-3">
                  <label className={lab}>Day<input type="date" name="day" required defaultValue={day} className={field} /></label>
                  <label className={lab}>Time<input type="time" name="time" required step={900} defaultValue={q.t ?? "10:00"} className={field} /></label>
                </div>
                {team.length > 1 && <label className={lab}>With<select name="staff" className={field}>{team.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
                {team.length === 1 && <input type="hidden" name="staff" value={team[0].id} />}
                <label className={lab}>Client
                  <select name="client" className={field} defaultValue={people.some((c) => c.id === q.client) ? q.client : ""}>
                    <option value="">Someone new</option>
                    {people.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <fieldset className="grid gap-3 border-l border-[#E3DFD9] pl-4">
                  <legend className="mb-1 text-[12px] text-lxsoft">If someone new</legend>
                  <input name="new_client" placeholder="Their name" className={field} />
                  <div className="grid grid-cols-2 gap-3"><input name="new_email" type="email" placeholder="Email" className={field} /><input name="new_phone" placeholder="Phone" className={field} /></div>
                  <label className={lab}>Brought in by
                    <select name="referred_by" className={field} defaultValue=""><option value="">No one</option>{people.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                  </label>
                </fieldset>
                <label className={lab}>Price <span className="text-[11px]">(blank uses the service price)</span><input name="price" inputMode="decimal" className={field} /></label>
                <label className={lab}>Notes<textarea name="notes" rows={2} className={field} /></label>
                <div><SaveButton className={btn}>Book it</SaveButton></div>
              </form>
            )}
          </div>
        </div>
      )}
    </Frame>
  )
}
