// Community › Events: lives on Zoom and gatherings in person. Members tap "I'm coming" in the community.
import { formatInTimeZone } from "date-fns-tz"
import { createAdminClient } from "@/lib/supabase/admin"
import { storeSessions, storeMembers } from "@/lib/store"
import { ownerStore } from "../../owner"
import Frame, { flat, hint } from "../../frame"
import { communityTabs } from "../../tabs"
import { saveEvent, removeEvent } from "../actions"
import SaveButton from "@/app/save-button"

const TZ = "America/New_York"
const field = "mt-1 block w-full border-0 border-b border-[#CFCBC3] bg-transparent px-0 py-2 text-[15px] text-lxink outline-none focus:border-lxink"
const lab = "block text-[11px] uppercase tracking-[.16em] text-[#8a857d]"

export default async function Page({ searchParams }: { searchParams: Promise<{ v?: string; edit?: string }> }) {
  const store = await ownerStore()
  const sp = await searchParams
  const v = sp.v === "past" ? "past" : "up"
  const all = (await storeSessions(store.id)).filter((s) => s.starts_at)
  const now = Date.now() - 2 * 3600000
  const up = all.filter((s) => new Date(s.starts_at!).getTime() >= now)
  const past = all.filter((s) => new Date(s.starts_at!).getTime() < now).reverse()
  const list = v === "up" ? up : past
  const { data: rs } = list.length ? await createAdminClient().from("store_rsvps").select("session_id, email").in("session_id", list.map((s) => s.id)) : { data: [] }
  const names = new Map((await storeMembers(store.id)).map((m) => [m.email.toLowerCase(), m.name]))
  const going = (id: string) => (rs ?? []).filter((r) => r.session_id === id)
  const editing = sp.edit === "new" ? null : all.find((s) => s.id === sp.edit)
  const showForm = sp.edit === "new" || !!editing
  const pills = [{ href: "/shop/manage/community/events", label: "Coming up", count: up.length || undefined, on: v === "up" }, { href: "/shop/manage/community/events?v=past", label: "Past", on: v === "past" }]

  return (
    <Frame kicker="Community" title="Events" tabs={communityTabs("Events")} pills={pills} action={<a href="/shop/manage/community/events?edit=new" className="inline-flex items-center rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline">+ New event</a>}>
      {showForm && (
        <form key={sp.edit} action={saveEvent} className="grid gap-6 border-y border-[#E3DFD9] py-6 md:grid-cols-2">
          <input type="hidden" name="id" value={editing?.id ?? ""} />
          <input type="hidden" name="mode" value={editing ? "edit" : "new"} />
          <p className="m-0 font-lux text-[26px] text-lxink md:col-span-2">{editing ? "Edit event" : "New event"}</p>
          <label className={lab + " md:col-span-2"}>Name<input name="title" required defaultValue={editing?.title ?? ""} placeholder="Tuesday Prayer" className={field} /></label>
          <label className={lab}>Date<input type="date" name="date" required defaultValue={editing ? formatInTimeZone(new Date(editing.starts_at!), TZ, "yyyy-MM-dd") : ""} className={field} /></label>
          <label className={lab}>Time<input type="time" name="time" required defaultValue={editing ? formatInTimeZone(new Date(editing.starts_at!), TZ, "HH:mm") : "19:00"} className={field} /></label>
          <fieldset className="md:col-span-2"><legend className={lab}>Where</legend>
            <div className="mt-2 flex gap-5 text-[14px] text-lxink"><label className="flex items-center gap-2"><input type="radio" name="kind" value="zoom" defaultChecked={!editing?.place} />Live on Zoom</label><label className="flex items-center gap-2"><input type="radio" name="kind" value="place" defaultChecked={!!editing?.place} />In person</label></div>
          </fieldset>
          <label className={lab}>Zoom link (for a live)<input name="zoom_url" defaultValue={editing?.zoom_url ?? store.live_url ?? ""} placeholder="https://zoom.us/j/…" className={field} /></label>
          <label className={lab}>Place (for in person)<input name="place" defaultValue={editing?.place ?? ""} placeholder="Somerset, NJ" className={field} /></label>
          <label className={lab + " md:col-span-2"}>A few words<textarea name="details" rows={2} defaultValue={editing?.details ?? ""} placeholder="Bring your journal." className={field} /></label>
          <label className={lab + " md:col-span-2"}>Recording link (after it's done)<input name="recording_url" defaultValue={editing?.recording_url ?? ""} placeholder="https://…" className={field} /></label>
          <div className="flex items-center gap-4 md:col-span-2"><SaveButton className="bg-lxink px-7 py-3 text-[13.5px] text-white">Save event</SaveButton><a href="/shop/manage/community/events" className="text-[13.5px] text-lxsoft no-underline">Cancel</a></div>
        </form>
      )}
      {list.length === 0 ? <p className={hint}>{v === "up" ? "Nothing coming up. Add a live or a gathering, and members can say they're coming." : "No past events yet."}</p> : (
        <div className={flat}>
          {list.map((s) => {
            const d = new Date(s.starts_at!)
            const g = going(s.id)
            return (
              <div key={s.id} className="grid items-center gap-4 border-b border-[#E3DFD9] py-5 last:border-0 md:grid-cols-[72px_1fr_120px_auto] md:gap-6">
                <span className="text-center"><span className="block text-[11px] uppercase tracking-[.2em] text-[#8a857d]">{formatInTimeZone(d, TZ, "MMM")}</span><span className="block font-lux text-[36px] leading-none text-lxink">{formatInTimeZone(d, TZ, "d")}</span></span>
                <span><span className="block font-lux text-[24px] text-lxink">{s.title}</span><span className="text-[13px] text-lxsoft">{formatInTimeZone(d, TZ, "EEE h:mm a")} · {s.place || (s.zoom_url ? "Live on Zoom" : "Place to come")}{s.recording_url ? " · Recording added" : ""}</span></span>
                <details className="text-[13.5px] text-lxink"><summary className="cursor-pointer list-none">{g.length} {v === "up" ? "going" : "came"}</summary><ul className="m-0 mt-2 list-none p-0 text-[12.5px] text-lxsoft">{g.map((r) => <li key={r.email}>{names.get(r.email.toLowerCase()) || r.email}</li>)}{!g.length && <li>No one yet</li>}</ul></details>
                <span className="flex gap-2"><a href={`/shop/manage/community/events?edit=${s.id}${v === "past" ? "&v=past" : ""}`} className="rounded-full bg-[#F1EFEC] px-4 py-2 text-[13px] text-lxink no-underline">{v === "past" && !s.recording_url ? "Add recording" : "Edit"}</a><form action={removeEvent.bind(null, s.id)}><button className="rounded-full bg-[#F1EFEC] px-4 py-2 text-[13px] text-lxsoft">Delete</button></form></span>
              </div>
            )
          })}
        </div>
      )}
      <p className={hint}>Events show in your community. Members tap &ldquo;I&rsquo;m coming&rdquo; and get a reminder email the day before. After a live, add the recording and members can watch it in the Library.</p>
    </Frame>
  )
}
