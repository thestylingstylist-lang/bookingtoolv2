// Her service menu, for clients: each service with its time and price, and a Book button right there.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import { storeBySlug, usd } from "@/lib/store"
import { services, plans, mins } from "@/lib/booking"
import { BK_CSS } from "./book-css"

export const dynamic = "force-dynamic"
const EVERY: Record<string, string> = { week: "a week", month: "a month", "3month": "every 3 months", year: "a year" }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const store = await storeBySlug((await params).slug)
  return { title: store ? `Book · ${store.name}` : "Book" }
}

export default async function Book({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ group?: string }> }) {
  const { slug } = await params
  const { group } = await searchParams
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const [menu, memberships] = await Promise.all([services(store.id), plans(store.id)])
  // A button can send them to one group only, like "For him". Everything else is one tap away.
  const all = [...new Set(menu.map((s) => s.category))]
  const cats = group && all.includes(group) ? [group] : all
  return (
    <div className="bkp">
      <header className="bar"><a className="nm" href={`/store/${slug}`}>{store.name}</a><a className="bl" href={`/store/${slug}`}>Back to the store</a></header>
      <main className="wrap">
        <p className="k">Book an appointment</p>
        <h1>Choose your service</h1>
        {cats.length < all.length && <p className="mute"><a href={`/store/${slug}/book`}>See all services</a></p>}
        {menu.length === 0 && <p className="mute">Booking opens soon.</p>}
        <div className="menu">
          {cats.map((c) => (
            <section key={c} className="cat">
              <p className="k">{c}</p>
              {menu.filter((s) => s.category === c).map((s) => (
                <div key={s.id} className="svc">
                  <div className="t"><b>{s.name}</b><span>{[mins(s.minutes), s.description].filter(Boolean).join(" · ")}</span></div>
                  <div className="p"><b>{usd(s.price_cents)}</b>{s.deposit_cents > 0 && <small>{usd(s.deposit_cents)} non-refundable deposit to book</small>}</div>
                  <a className="btn" href={`/store/${slug}/book/${s.id}`}>Book</a>
                </div>
              ))}
            </section>
          ))}
        </div>
        {memberships.length > 0 && (
          <section style={{ marginTop: 64 }}>
            <p className="k">Memberships</p>
            <h2 style={{ marginTop: 6 }}>Come back for less</h2>
            <div className="menu" style={{ marginTop: 12 }}>
              {memberships.map((p) => (
                <div key={p.id} className="svc">
                  <div className="t"><b>{p.name}</b><span>{p.includes.map((i) => `${i.count} × ${menu.find((s) => s.id === i.service_id)?.name ?? "service"}`).join(" · ") || p.description}</span></div>
                  <div className="p"><b>{usd(p.price_cents)}</b><small>{EVERY[p.every] ?? "a month"}</small></div>
                  <a className="btn line" href={`/store/${slug}/book/plan/${p.id}`}>Join</a>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
      <style>{BK_CSS}</style>
    </div>
  )
}
