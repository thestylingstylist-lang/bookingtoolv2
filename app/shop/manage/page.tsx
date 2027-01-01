// Home: her day as one line across the screen. Green marks only what needs her; everything else was handled.
import { formatInTimeZone } from "date-fns-tz"
import { createAdminClient } from "@/lib/supabase/admin"
import { storeSessions, storeMembers, stripeMembers, storeProducts, usd, liveNow, lowAt, stockOf, storeParts } from "@/lib/store"
import { services as bookable } from "@/lib/booking"
import { goLive, endLive } from "@/app/admin/stores/actions"
import { recentOrders, abandonedCarts } from "./overview"
import { ownerStore } from "./owner"
import { panel, hint } from "./frame"
import WeekView, { addDays, type WeekItem } from "@/app/calendar/week-view"
import StartHere, { type Step } from "./start/start-here"
import ShopTour from "./tour"
import { siteUrl } from "@/lib/stripe"

const TZ = "America/New_York"
const DAY = 86400000
type Moment = { at: Date; title: string; note: string; kind: "need" | "done" | "next"; action?: React.ReactNode }

export default async function Home() {
  const store = await ownerStore()
  const [orders, carts, sessions, paying, records, products] = await Promise.all([recentOrders(store, 50), abandonedCarts(store), storeSessions(store.id), stripeMembers(store), storeMembers(store.id), storeProducts(store.id, true)])
  let posts = 0
  try { const { count } = await createAdminClient().from("store_posts").select("id", { count: "exact", head: true }).eq("store_id", store.id); posts = count ?? 0 } catch {}

  const now = new Date()
  const today = formatInTimeZone(now, TZ, "yyyy-MM-dd")
  const isToday = (d: Date) => formatInTimeZone(d, TZ, "yyyy-MM-dd") === today
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
  const earned = (orders ?? []).filter((o) => o.when.getTime() >= monthStart).reduce((a, o) => a + o.total, 0)
  const seen = new Map(records.map((r) => [r.email.toLowerCase(), r.last_seen ? new Date(r.last_seen).getTime() : 0]))
  const members = paying.filter((p) => p.active)
  const activeWeek = members.filter((p) => now.getTime() - (seen.get(p.email) ?? 0) <= 7 * DAY).length
  const live = liveNow(store)

  const moments: Moment[] = []
  // A membership on its own shows as "New member" below, not as an order.
  const memberTitles = new Set(products.filter((p) => p.kind === "membership").map((p) => p.title))
  const onlyMembership = (o: { items: string }) => o.items.split(", ").every((t) => memberTitles.has(t.replace(/ \(.*\)$/, "")) || /^Monthly gift/.test(t))
  for (const o of (orders ?? []).filter((o) => isToday(o.when) && !onlyMembership(o))) moments.push({ at: o.when, title: `New order · ${usd(o.total)}`, note: `${o.who} · ${o.items}. Sent automatically.`, kind: "done" })
  for (const m of paying.filter((p) => isToday(new Date(p.since * 1000)))) moments.push({ at: new Date(m.since * 1000), title: "New member", note: `${m.name || m.email} joined.`, kind: "done" })
  const needs = (carts ?? []).filter((c) => now.getTime() - c.when.getTime() < 2 * DAY && c.email)
  for (const c of needs.filter((c) => isToday(c.when))) moments.push({ at: c.when, title: "Unfinished checkout", note: c.who, kind: "need" })
  for (const s of sessions.filter((s) => s.starts_at && isToday(new Date(s.starts_at)))) {
    const at = new Date(s.starts_at!)
    moments.push({ at, title: s.title, note: `${formatInTimeZone(at, TZ, "h:mm a")} · live`, kind: at > now ? "next" : "done" })
  }
  moments.sort((a, b) => a.at.getTime() - b.at.getTime())
  const week: WeekItem[] = sessions.filter((s) => s.starts_at).map((s) => ({ id: s.id, start: new Date(s.starts_at!), end: new Date(new Date(s.starts_at!).getTime() + 3600000), color: "#9BD63A", title: s.title, tag: "Live session", href: "/shop/manage/sessions" }))

  const startH = 7, endH = 22
  const pos = (d: Date) => {
    const h = Number(formatInTimeZone(d, TZ, "H")) + Number(formatInTimeZone(d, TZ, "m")) / 60
    return Math.min(96, Math.max(0, ((h - startH) / (endH - startH)) * 100))
  }
  // Her setup steps follow what her account has: a booking-only owner never sees shop or community steps.
  const parts = storeParts(store.page)
  const svcCount = parts.includes("booking") ? (await bookable(store.id)).length : 0
  const steps = [
    ...(parts.includes("booking") ? [{ done: svcCount > 0, label: "Add your first service", href: "/shop/manage/services" }] : []),
    ...(parts.includes("shop") ? [{ done: products.some((p) => p.active), label: "Add your first product", href: "/shop/manage/products" }] : []),
    { done: !!store.stripe_account_id, label: "Connect your payments", href: "/shop/manage/settings" },
    { done: store.page?.template === "studio", label: "Design your page", href: "/shop/manage/page" },
    ...(parts.includes("community") ? [
      { done: !!store.live_url, label: "Add your Zoom link so you can go live", href: "/shop/manage/settings" },
      { done: posts > 0, label: "Write a welcome post for new members", href: `/store/${store.slug}/community` },
    ] : []),
  ]
  // Start here: how Marvberry works, shown until she's walked through it or hides it.
  const did = new Set((store.page?.start_done ?? "").split(",").filter(Boolean))
  let appts = 0, people = 0
  if (parts.includes("booking")) {
    const db = createAdminClient()
    const [a, c] = await Promise.all([db.from("store_appointments").select("id", { count: "exact", head: true }).eq("store_id", store.id), db.from("store_clients").select("id", { count: "exact", head: true }).eq("store_id", store.id)])
    appts = a.count ?? 0; people = c.count ?? 0
  }
  const link = `${siteUrl()}/store/${store.slug}`
  const pg = (store.page ?? {}) as Record<string, string>
  // Paid and started the welcome questions, but hasn't reached the end yet.
  const welcomeLeft = pg.onboard === "1"
  const tour: Step[] = [
    // Setup first: if the welcome questions aren't finished, that's step one of Start here.
    ...(welcomeLeft ? [{ key: "setup", title: "Finish setting up", text: "Pick up right where you left off. A few quick things, and your store is ready to sell.", button: "Continue setup", href: "/shop/welcome", done: false }] : []),
    { key: "site", title: "This is your website", text: "It\u2019s live right now. This is exactly what your clients see when they open your link.", button: "Open my website", href: `/store/${store.slug}`, newTab: true, done: did.has("site") },
    ...(parts.includes("booking") ? [
      { key: "book", title: "How bookings come in", text: "Book yourself a test appointment, the way a client would. It lands on your schedule here, and you get the same email your clients get.", button: "Book a test appointment", href: `/store/${store.slug}/book`, newTab: true, done: did.has("book") || appts > 0 },
      { key: "clients", title: "Where your clients live", text: "Everyone who books is saved in Clients, with their visits and notes. Bring your list over from your old booking tool so everyone is in one place.", button: "Bring my clients over", href: "/shop/manage/clients/import", done: did.has("clients") || people > 0 },
    ] : []),
    ...(parts.includes("shop") ? [{ key: "shop", title: "How orders come in", text: "Add what you sell. When someone buys, the order shows up here, and the receipt goes out by itself.", button: products.length ? "See my products" : "Add my first product", href: "/shop/manage/products", done: did.has("shop") || products.length > 0 }] : []),
    ...(parts.includes("community") ? [{ key: "people", title: "Your community", text: "This is where your members gather. Write a short welcome so the first people who join know they\u2019re in the right place.", button: "Write a welcome post", href: `/store/${store.slug}/community`, newTab: true, done: did.has("people") || posts > 0 }] : []),
    ...(!store.stripe_account_id && (parts.includes("shop") || parts.includes("community") || svcCount > 0) ? [{ key: "paid", title: "Get paid", text: "Connect your payments so deposits and orders go straight to your bank.", button: "Connect my payments", href: "/shop/manage/settings", done: did.has("paid") }] : []),
    { key: "share", title: "Share your link", text: "Send your link to one client today. That\u2019s when it clicks: you\u2019ll watch their booking come in.", button: "Copy my link", copy: link, done: did.has("share") },
  ]
  const showTour = !did.has("hidden")

  const low = products.filter((p) => p.active && stockOf(p) != null && stockOf(p)! <= lowAt(p))
  const needCount = needs.length + low.length
  const first = (pg.owner_name || store.name).split(/\s+/)[0]

  return (
    <div className="flex flex-col gap-6 p-3 sm:p-4 sm:pl-0">
      <div className="flex flex-col gap-7 rounded-[28px] bg-[#F8F7F5] px-6 py-8 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="m-0 text-[11px] font-medium uppercase tracking-[.2em] text-[#8a857d]">{formatInTimeZone(now, TZ, "EEEE, MMMM d")}</p>
            <h1 className="m-0 mt-2 font-lux text-[40px] font-normal leading-[1.05] sm:text-[46px]">Good {Number(formatInTimeZone(now, TZ, "H")) < 12 ? "morning" : Number(formatInTimeZone(now, TZ, "H")) < 17 ? "afternoon" : "evening"}, {first}.</h1>
            <p className="m-0 mt-2 text-lxsoft">{needCount === 0 ? "Nothing needs you right now. Everything is handled." : `${needCount === 1 ? "One thing needs" : `${needCount} things need`} you today. Everything else is handled.`}</p>
          </div>
          <div className="flex gap-10 text-right">
            <div><b className="block font-lux text-[32px] font-normal">{usd(earned)}</b><span className="text-[12px] text-[#8a857d]">this month</span></div>
            <div><b className="block font-lux text-[32px] font-normal">{members.length}</b><span className="text-[12px] text-[#8a857d]">members</span></div>
            <div><b className="block font-lux text-[32px] font-normal">{activeWeek}</b><span className="text-[12px] text-[#8a857d]">active this week</span></div>
          </div>
        </div>

        {/* One guide: Start here. Unfinished setup is its first step. */}
        {(showTour || welcomeLeft) && <StartHere name={store.name} steps={tour} />}
        {/* The menu tour plays once, after setup is finished. */}
        <ShopTour auto={!welcomeLeft} />

        <section className={panel + " pb-8 pt-7"}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="m-0 font-lux text-[26px] font-normal">Your day</h2>
            <div className="flex gap-5 text-[12px] text-lxsoft">
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-[#9BD63A]" />Needs you</span>
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-lxink" />Handled for you</span>
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full border border-[#aaa] bg-white" />Coming up</span>
            </div>
          </div>
          {moments.length === 0 && <p className={hint + " mt-2"}>A quiet day so far. Orders, new members and live sessions show up on this line as they happen.</p>}
          {(
            <div className={"relative mt-6 hidden md:block " + (moments.length ? "h-[260px]" : "h-[120px]")}>
              <div className={"absolute inset-x-0 h-px bg-[#DCD8D2] " + (moments.length ? "top-[130px]" : "top-[50px]")} />
              <div className={"absolute inset-x-0 flex justify-between text-[11px] text-[#a29d95] " + (moments.length ? "top-[142px]" : "top-[62px]")}>{[7, 9, 11, 13, 15, 17, 19, 21].map((h) => <span key={h}>{h % 12 === 0 ? 12 : h % 12} {h < 12 ? "am" : "pm"}</span>)}</div>
              <div className={"absolute w-px bg-lxink " + (moments.length ? "bottom-6 top-6" : "bottom-2 top-6")} style={{ left: `${pos(now)}%` }}><span className="absolute -left-[18px] -top-5 rounded-full bg-lxink px-2 py-0.5 text-[11px] text-white">Now</span></div>
              {moments.map((m, i) => {
                const up = i % 2 === 0
                return (
                  <div key={i} className="absolute w-[220px]" style={{ left: `min(${pos(m.at)}%, calc(100% - 220px))`, top: up ? 20 : 150 }}>
                    <div className={"rounded-[14px] px-3.5 py-2.5 " + (m.kind === "need" ? "bg-[#E8F8C4]" : m.kind === "next" ? "border border-dashed border-[#cfcac2]" : "bg-[#F4F2EF]")}>
                      <b className="block text-[14px] font-medium">{m.title}</b><small className="text-[12px] text-lxsoft">{m.note}</small>
                    </div>
                  </div>
                )
              })}
              {moments.map((m, i) => <span key={"d" + i} className={"absolute top-[125px] h-[11px] w-[11px] rounded-full border-2 border-white shadow-[0_0_0_1px_#DCD8D2] " + (m.kind === "need" ? "bg-[#9BD63A]" : m.kind === "next" ? "bg-white" : "bg-lxink")} style={{ left: `${pos(m.at)}%` }} />)}
            </div>
          )}
          {moments.length > 0 && (
            <div className="mt-5 flex flex-col gap-2 md:hidden">
              {moments.map((m, i) => <div key={i} className={"rounded-[14px] px-3.5 py-2.5 " + (m.kind === "need" ? "bg-[#E8F8C4]" : "bg-[#F4F2EF]")}><b className="block text-[14px] font-medium">{formatInTimeZone(m.at, TZ, "h:mm a")} · {m.title}</b><small className="text-[12px] text-lxsoft">{m.note}</small></div>)}
            </div>
          )}
        </section>

        <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]" id="needs">
          <section className={panel}>
            <h3 className="m-0 mb-2 font-lux text-[22px] font-normal">Needs you</h3>
            {needCount === 0 && <p className={hint}>You&rsquo;re all caught up.</p>}
            {low.slice(0, 3).map((p) => (
              <div key={p.id} className="flex items-start gap-3.5 border-t border-[#EEEBE7] py-3 first-of-type:border-0">
                <i className="mt-1.5 h-[9px] w-[9px] shrink-0 rounded-full bg-[#9BD63A]" />
                <div className="flex-1"><b className="font-medium">{stockOf(p) === 0 ? `${p.title} is sold out` : `${p.title} is running low`}</b><small className="mt-0.5 block text-[12.5px] text-lxsoft">{stockOf(p) === 0 ? "It shows as sold out until you add more." : `${stockOf(p)} left. Time to reorder${p.vendor ? ` from ${p.vendor}` : ""}.`}</small></div>
                <a href="/shop/manage/products?v=inventory" className="whitespace-nowrap rounded-full bg-lxink px-3.5 py-1.5 text-[12.5px] text-white no-underline">Update count</a>
              </div>
            ))}
            {needs.slice(0, 4).map((c) => (
              <div key={c.id} className="flex items-start gap-3.5 border-t border-[#EEEBE7] py-3 first-of-type:border-0">
                <i className="mt-1.5 h-[9px] w-[9px] shrink-0 rounded-full bg-[#9BD63A]" />
                <div className="flex-1"><b className="font-medium">{c.who} didn&rsquo;t finish checking out</b><small className="mt-0.5 block text-[12.5px] text-lxsoft">{c.items} · {usd(c.total)}. A kind note often brings people back.</small></div>
                <a href={`mailto:${c.email}?subject=${encodeURIComponent(`Your cart at ${store.name}`)}`} className="whitespace-nowrap rounded-full bg-lxink px-3.5 py-1.5 text-[12.5px] text-white no-underline">Send a note</a>
              </div>
            ))}
            <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#EEEBE7] pt-4">
              {live ? (
                <><span className="flex items-center gap-2 text-[14px]"><i className="h-2 w-2 rounded-full bg-red-600" />You&rsquo;re live</span><form action={endLive.bind(null, store.id)}><button className="rounded-full border border-lxink px-4 py-1.5 text-[13px]">End live</button></form></>
              ) : store.live_url ? (
                <form action={goLive.bind(null, store.id)} className="flex items-center gap-3"><input type="hidden" name="live_url" value={store.live_url} /><button className="rounded-full bg-lxink px-5 py-2 text-[13px] text-white">Go live</button><span className={hint}>Members see a Join button the moment you start.</span></form>
              ) : <p className={hint}>Add your Zoom link in <a href="/shop/manage/settings" className="text-lxink">Settings</a> to go live.</p>}
            </div>
          </section>
          <section className={panel}>
            <h3 className="m-0 mb-1 font-lux text-[22px] font-normal">Getting set up</h3>
            <p className={hint + " mb-3"}>One step at a time. Each takes a few minutes.</p>
            <div className="flex flex-col gap-2.5">
              {steps.map((s, i) => (
                <a key={s.label} href={s.href} className={"flex items-center gap-3 text-[14px] no-underline " + (s.done ? "text-[#8a857d] line-through" : "text-lxink")}>
                  <span className={"grid h-6 w-6 place-items-center rounded-full text-[12px] " + (s.done ? "bg-[#C6EE6A] text-lxink no-underline" : "bg-[#F4F2EF]")}>{s.done ? "✓" : i + 1}</span>{s.label}
                </a>
              ))}
            </div>
          </section>
        </div>
        <section className={panel + " px-3 pb-3 pt-6 sm:px-4"}>
          <div className="flex items-baseline justify-between px-3">
            <h3 className="m-0 font-lux text-[22px] font-normal">This week</h3>
            <a href="/shop/manage/calendar" className="text-[13px] text-lxink">Open the calendar</a>
          </div>
          <WeekView monday={addDays(today, -(Number(formatInTimeZone(now, TZ, "i")) - 1))} todayKey={today} now={now} tz={TZ} items={week} due={[]} weekdays={[1, 2, 3, 4, 5, 6, 7]} dayStart={9} dayEnd={18} legend={false} />
        </section>
      </div>
    </div>
  )
}
