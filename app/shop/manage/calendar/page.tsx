import { formatInTimeZone } from "date-fns-tz"
import StoreEditor from "@/app/admin/stores/[id]/editor"
import WeekView, { addDays, type WeekItem } from "@/app/calendar/week-view"
import { storeSessions } from "@/lib/store"
import { ownerStore } from "../owner"

const TZ = "America/New_York"

export default async function Calendar({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const store = await ownerStore()
  const sessions = await storeSessions(store.id)
  const now = new Date()
  const todayKey = formatInTimeZone(now, TZ, "yyyy-MM-dd")
  const shift = (parseInt((await searchParams).w ?? "0") || 0) * 7
  const monday = addDays(addDays(todayKey, -(Number(formatInTimeZone(now, TZ, "i")) - 1)), shift)
  const items: WeekItem[] = sessions.filter((s) => s.starts_at).map((s) => {
    const start = new Date(s.starts_at!)
    return { id: s.id, start, end: new Date(start.getTime() + 3600000), color: "#C2A46B", title: s.title, tag: "Live session" }
  })
  const w = shift / 7
  return (
    <div className="px-6 py-8 sm:px-10">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="m-0 font-lux text-[38px] font-normal">Calendar</h1>
        <div className="flex gap-4 text-sm"><a href={`?w=${w - 1}`} className="text-lxink">&larr; Last week</a>{w !== 0 && <a href="?" className="text-lxink">This week</a>}<a href={`?w=${w + 1}`} className="text-lxink">Next week &rarr;</a></div>
      </div>
      <WeekView monday={monday} todayKey={todayKey} now={now} tz={TZ} items={items} due={[]} weekdays={[1, 2, 3, 4, 5, 6, 7]} dayStart={9} dayEnd={18} />
      <div className="mt-10"><StoreEditor id={store.id} owner part="sessions" /></div>
    </div>
  )
}
