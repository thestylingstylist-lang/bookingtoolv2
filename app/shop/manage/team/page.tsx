// Her team: who takes appointments, their hours, and which services they do. The owner is always on it.
// Adding past the seats on her plan asks her to upgrade.
import Link from "next/link"
import { ownerStore } from "../owner"
import Frame, { panel, hint, btn } from "../frame"
import { bookingTabs } from "../tabs"
import { staff, services, seatsOf, initials, DAYS, DEFAULT_HOURS, STAFF_TONES, allAppointments, type Staff } from "@/lib/booking"
import { usd } from "@/lib/store"
import { saveStaff, removeStaff } from "../booking/actions"
import SaveButton from "@/app/save-button"
import Upgrade from "./upgrade"

export const dynamic = "force-dynamic"

const field = "w-full rounded-[12px] border border-[#E3DFD9] bg-white px-3.5 py-2.5 text-[14px] text-lxink"
const lab = "grid gap-1.5 text-[12px] text-lxsoft"
const TIMES = Array.from({ length: 34 }, (_, i) => { const m = 6 * 60 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}` })
const nice = (t: string) => { const [h, m] = t.split(":").map(Number); return `${((h + 11) % 12) + 1}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}` }

export default async function Team({ searchParams }: { searchParams: Promise<{ edit?: string; upgrade?: string }> }) {
  const store = await ownerStore()
  const q = await searchParams
  const [team, menu, appts] = await Promise.all([staff(store), services(store.id, true), allAppointments(store.id)])
  const seats = seatsOf(store)
  const full = team.length >= seats
  const editing = q.edit === "new" ? null : team.find((s) => s.id === q.edit)
  const since = Date.now() - 30 * 86400000
  const month = (s: Staff) => appts.filter((a) => a.staff_id === s.id && a.status === "done" && new Date(a.starts_at).getTime() >= since)

  const form = (s: Staff | null) => {
    const hours = s?.hours ?? DEFAULT_HOURS
    return (
      <form action={saveStaff.bind(null, s?.id ?? null)} className={panel + " grid gap-5 py-7"}>
        <h3 className="m-0 font-lux text-[26px] font-normal">{s ? s.name : "Add to your team"}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={lab}>Name<input name="name" required defaultValue={s?.name ?? ""} className={field} /></label>
          <label className={lab}>What they do<input name="role" defaultValue={s?.role ?? ""} placeholder="Lash artist" className={field} /></label>
          <label className={lab}>Email<input name="email" type="email" defaultValue={s?.email ?? ""} className={field} /></label>
          <label className={lab}>Phone<input name="phone" defaultValue={s?.phone ?? ""} className={field} /></label>
        </div>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[12px] text-lxsoft">Hours clients can book</legend>
          {DAYS.map((d, i) => {
            const k = String(i + 1), h = hours[k]
            return (
              <div key={d} className="flex flex-wrap items-center gap-3 border-b border-[#EEEBE6] py-2">
                <label className="flex w-24 items-center gap-2 text-[14px] text-lxink"><input type="checkbox" name={`on_${k}`} defaultChecked={!!h} className="h-4 w-4 accent-[#22201D]" />{d}</label>
                <select name={`open_${k}`} defaultValue={h?.[0] ?? "09:00"} className="rounded-[10px] border border-[#E3DFD9] bg-white px-2.5 py-1.5 text-[13px]">{TIMES.map((t) => <option key={t} value={t}>{nice(t)}</option>)}</select>
                <span className="text-[12px] text-lxsoft">to</span>
                <select name={`close_${k}`} defaultValue={h?.[1] ?? "17:00"} className="rounded-[10px] border border-[#E3DFD9] bg-white px-2.5 py-1.5 text-[13px]">{TIMES.map((t) => <option key={t} value={t}>{nice(t)}</option>)}</select>
              </div>
            )
          })}
        </fieldset>
        {menu.length > 0 && (
          <fieldset className="grid gap-2 sm:grid-cols-2">
            <legend className="mb-2 text-[12px] text-lxsoft">Services they do <span className="text-[11px]">(none ticked means all of them)</span></legend>
            {menu.map((m) => <label key={m.id} className="flex items-center gap-2 text-[14px] text-lxink"><input type="checkbox" name="svc" value={m.id} defaultChecked={s?.service_ids?.includes(m.id)} className="h-4 w-4 accent-[#22201D]" />{m.name}</label>)}
          </fieldset>
        )}
        <div className="flex items-center gap-4"><SaveButton className={btn}>{s ? "Save" : "Add"}</SaveButton><Link href="/shop/manage/team" className="text-[13px] text-lxsoft">Cancel</Link></div>
      </form>
    )
  }

  return (
    <Frame kicker="Booking" title="Team" tabs={bookingTabs("Team")} action={full ? <Upgrade seats={seats} label="+ Add a team member" open={q.upgrade === "1"} /> : <Link href="?edit=new" className={btn}>+ Add a team member</Link>}>
      {(q.edit === "new" && !full) || editing ? form(editing ?? null) : null}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {team.map((s, i) => {
          const done = month(s)
          const days = DAYS.filter((_, d) => (s.hours ?? DEFAULT_HOURS)[String(d + 1)])
          return (
            <div key={s.id} className={panel + " py-6"}>
              <div className="flex items-center gap-4">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full font-lux text-[20px] text-lxink" style={{ background: STAFF_TONES[i % STAFF_TONES.length] }}>{initials(s.name)}</span>
                <div className="min-w-0">
                  <p className="m-0 truncate text-[16px] text-lxink">{s.name}</p>
                  <p className="m-0 text-[12.5px] text-lxsoft">{s.is_owner ? "Owner" : s.role || "Team"}</p>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[#EEEBE6] pt-4">
                <div><p className="m-0 font-lux text-[26px] leading-none text-lxink">{done.length}</p><p className="m-0 mt-1 text-[11px] uppercase tracking-[.14em] text-lxsoft">Last 30 days</p></div>
                <div><p className="m-0 font-lux text-[26px] leading-none text-lxink">{usd(done.reduce((n, a) => n + Math.max(a.paid_cents, a.price_cents), 0))}</p><p className="m-0 mt-1 text-[11px] uppercase tracking-[.14em] text-lxsoft">Brought in</p></div>
              </div>
              <p className="m-0 mt-4 text-[12.5px] text-lxsoft">{days.length ? days.join(" · ") : "No hours set"}</p>
              <div className="mt-4 flex gap-4 text-[12.5px]">
                <Link href={`?edit=${s.id}`} className="text-lxink underline-offset-4 hover:underline">Hours and services</Link>
                {!s.is_owner && <form action={removeStaff.bind(null, s.id)}><button className="text-lxsoft hover:text-lxink">Remove</button></form>}
              </div>
            </div>
          )
        })}
      </div>
      <p className={hint}>{seats === 1 ? "Your plan is for one person. Add a team member to grow to a team plan." : `Your plan has room for ${seats} on the team.`}</p>
    </Frame>
  )
}
