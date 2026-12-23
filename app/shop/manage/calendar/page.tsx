import { formatInTimeZone } from "date-fns-tz"
import WeekView, { addDays, type WeekItem } from "@/app/calendar/week-view"
import { storeSessions } from "@/lib/store"
import { ownerStore } from "../owner"
import Frame, { panel } from "../frame"
import { bookingTabs } from "../tabs"

const TZ = "America/New_York"

export default async function Calendar({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const store = await ownerStore()
  const sessions = await storeSessions(store.id)
  const now = new Date()
  const todayKey = formatInTimeZone(now, TZ, "yyyy-MM-dd")
  const w = parseInt((await searchParams).w ?? "0") || 0
  const monday = addDays(addDays(todayKey, -(Number(formatInTimeZone(now, TZ, "i")) - 1)), w * 7)
  const items: WeekItem[] = sessions.filter((s) => s.starts_at).map((s) => {
    const start = new Date(s.starts_at!)
    return { id: s.id, start, end: new Date(start.getTime() + 3600000), color: "#9BD63A", title: s.title, tag: "Live session", href: "/shop/manage/sessions" }
  })
  const pills = [
    { href: `?w=${w - 1}`, label: "← Last week" },
    { href: "?", label: "This week", on: w === 0 },
    { href: `?w=${w + 1}`, label: "Next week →" },
  ]
  return (
    <Frame kicker="Booking" title="Calendar" tabs={bookingTabs("Calendar")} pills={pills} action={<a href="/shop/manage/sessions" className="inline-flex rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline">+ Add a session</a>}>
      <div className={panel + " px-2 py-2 sm:px-3"}><WeekView monday={monday} todayKey={todayKey} now={now} tz={TZ} items={items} due={[]} weekdays={[1, 2, 3, 4, 5, 6, 7]} dayStart={9} dayEnd={18} legend={false} /></div>
    </Frame>
  )
}
