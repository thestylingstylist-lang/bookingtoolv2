// Home: the shop at a glance in squares, then the week on the calendar, front and centre.
import { formatInTimeZone } from "date-fns-tz"
import { storeSessions, storeMembers, stripeMembers, usd, liveNow } from "@/lib/store"
import { goLive, endLive } from "@/app/admin/stores/actions"
import WeekView, { addDays, type WeekItem } from "@/app/calendar/week-view"
import { recentOrders } from "./overview"
import { ownerStore } from "./owner"

const TZ = "America/New_York"
const DAY = 86400000
const sq = "flex min-h-[210px] flex-col border border-lxhair bg-white p-6"
const kicker = "m-0 text-[11px] uppercase tracking-[.18em] text-lxsoft"

export default async function Home() {
  const store = await ownerStore()
  const [orders, sessions, paying, records] = await Promise.all([recentOrders(store), storeSessions(store.id), stripeMembers(store), storeMembers(store.id)])
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
  const month = (orders ?? []).filter((o) => o.when.getTime() >= monthStart)
  const seen = new Map(records.map((r) => [r.email.toLowerCase(), r.last_seen ? new Date(r.last_seen).getTime() : 0]))
  const activeMembers = paying.filter((p) => p.active)
  const active = activeMembers.filter((p) => now.getTime() - (seen.get(p.email) ?? 0) <= 30 * DAY).length
  const live = liveNow(store)

  const todayKey = formatInTimeZone(now, TZ, "yyyy-MM-dd")
  const monday = addDays(todayKey, -(Number(formatInTimeZone(now, TZ, "i")) - 1))
  const items: WeekItem[] = sessions.filter((s) => s.starts_at).map((s) => {
    const start = new Date(s.starts_at!)
    return { id: s.id, start, end: new Date(start.getTime() + 3600000), color: "#C2A46B", title: s.title, tag: "Live session", href: "/shop/manage/calendar" }
  })

  return (
    <div className="px-6 py-8 sm:px-10">
      <p className={kicker}>{formatInTimeZone(now, TZ, "EEEE, MMMM d")}</p>
      <h1 className="m-0 mt-2 font-lux text-[38px] font-normal leading-tight">Good to see you.</h1>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <a href="/shop/manage/orders" className={`${sq} text-lxink no-underline hover:border-lxgold`}>
          <p className={kicker}>Your shop</p>
          {orders === null ? <p className="mt-auto text-sm text-lxsoft">Connect Stripe in Settings and your sales show up here.</p> : (
            <>
              <p className="m-0 mt-auto font-lux text-[44px] leading-none">{usd(month.reduce((a, o) => a + o.total, 0))}</p>
              <p className="m-0 mt-2 text-sm text-lxsoft">{month.length} {month.length === 1 ? "order" : "orders"} this month · 0 waiting</p>
            </>
          )}
        </a>
        <a href="/shop/manage/community" className={`${sq} text-lxink no-underline hover:border-lxgold`}>
          <p className={kicker}>Your community</p>
          <p className="m-0 mt-auto font-lux text-[44px] leading-none">{activeMembers.length}</p>
          <p className="m-0 mt-2 text-sm text-lxsoft">{activeMembers.length === 1 ? "member" : "members"} · {active} active this month</p>
        </a>
        <div className={sq}>
          <p className={kicker}>Coming up</p>
          {(() => {
            const next = sessions.find((s) => s.starts_at && new Date(s.starts_at).getTime() >= now.getTime() - 3600000)
            return next ? (
              <>
                <p className="m-0 mt-auto font-lux text-[24px] leading-tight">{next.title}</p>
                <p className="m-0 mt-2 text-sm text-lxsoft">{formatInTimeZone(new Date(next.starts_at!), TZ, "EEE, MMM d · h:mm a")} ET</p>
              </>
            ) : <p className="mt-auto text-sm text-lxsoft">Nothing scheduled. <a href="/shop/manage/calendar" className="text-lxink">Add a session</a></p>
          })()}
        </div>
        <div className={sq}>
          <p className={kicker}>Live</p>
          {live ? (
            <>
              <p className="m-0 mt-auto flex items-center gap-2 font-lux text-[24px]"><span className="h-2 w-2 rounded-full bg-red-600" />You&rsquo;re live</p>
              <form action={endLive.bind(null, store.id)} className="mt-3"><button className="rounded-[2px] border border-lxink px-5 py-2 text-sm">End live</button></form>
            </>
          ) : store.live_url ? (
            <form action={goLive.bind(null, store.id)} className="mt-auto">
              <input type="hidden" name="live_url" value={store.live_url} />
              <p className="m-0 mb-3 text-sm text-lxsoft">Members see a Join button the moment you start.</p>
              <button className="rounded-[2px] bg-lxink px-6 py-2.5 text-sm text-white">Go live</button>
            </form>
          ) : <p className="mt-auto text-sm text-lxsoft">Add your Zoom link in <a href="/shop/manage/settings" className="text-lxink">Settings</a> to go live.</p>}
        </div>
      </div>

      <section className="mt-10">
        <div className="flex items-baseline justify-between">
          <h2 className="m-0 font-lux text-[26px] font-normal">This week</h2>
          <a href="/shop/manage/calendar" className="text-sm text-lxink">Open the calendar</a>
        </div>
        <WeekView monday={monday} todayKey={todayKey} now={now} tz={TZ} items={items} due={[]} weekdays={[1, 2, 3, 4, 5, 6, 7]} dayStart={9} dayEnd={18} />
      </section>
    </div>
  )
}
