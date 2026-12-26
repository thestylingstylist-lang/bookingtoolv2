import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { formatInTimeZone } from "date-fns-tz"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import { storeBySlug } from "@/lib/store"
import { services, staff, does, mins, tzOf, rulesOf, appointments, openTimes } from "@/lib/booking"
import { addDays } from "@/app/calendar/week-view"
import { BK_CSS } from "../book-css"
import BookFlow from "../book-flow"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string; id: string }> }): Promise<Metadata> {
  const store = await storeBySlug((await params).slug)
  return { title: store ? `Book · ${store.name}` : "Book", robots: { index: false } }
}

export default async function BookOne({ params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const [menu, team] = await Promise.all([services(store.id), staff(store)])
  const s = menu.find((x) => x.id === id)
  if (!s) notFound()
  const tz = tzOf(store)
  const today = formatInTimeZone(new Date(), tz, "yyyy-MM-dd")
  // Only the days she can actually be booked, as far ahead as she allows.
  const r = rulesOf(store)
  const booked = await appointments(store.id, new Date(Date.now() - 86400000), new Date(Date.now() + (r.ahead + 2) * 86400000))
  const crew = team.filter((t) => does(t, s.id))
  const days = Array.from({ length: r.ahead + 1 }, (_, i) => addDays(today, i))
    .filter((k) => openTimes({ day: k, service: s, team: crew, booked, tz, leadMin: r.notice * 60, gapMin: r.gap, closed: r.closed }).length > 0)
    .map((k) => {
      const d = new Date(`${k}T12:00:00Z`)
      return { key: k, dow: formatInTimeZone(d, "UTC", "EEE"), date: formatInTimeZone(d, "UTC", "d"), month: formatInTimeZone(d, "UTC", "MMM") }
    })
  return (
    <div className="bkp">
      <header className="bar"><a className="nm" href={`/store/${slug}`}>{store.name}</a><a className="bl" href={`/store/${slug}/book`}>All services</a></header>
      <BookFlow slug={slug} store={store.name} days={days} stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""}
        team={team.filter((t) => does(t, s.id)).map((t) => ({ id: t.id, name: t.name }))}
        svc={{ id: s.id, name: s.name, description: s.description, minutes: mins(s.minutes), price: s.price_cents, deposit: store.stripe_account_id ? Math.min(s.deposit_cents, s.price_cents) : 0 }} />
      <style>{BK_CSS}</style>
    </div>
  )
}
