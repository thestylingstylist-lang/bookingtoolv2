import type { Metadata } from "next"
import { notFound } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import { storeBySlug, usd } from "@/lib/store"
import { plans, services } from "@/lib/booking"
import { BK_CSS } from "../../book-css"
import JoinPlan from "./join"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Membership", robots: { index: false } }
const EVERY: Record<string, string> = { week: "a week", month: "a month", "3month": "every 3 months", year: "a year" }

export default async function Plan({ params, searchParams }: { params: Promise<{ slug: string; id: string }>; searchParams: Promise<{ joined?: string }> }) {
  const { slug, id } = await params
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const [list, menu] = await Promise.all([plans(store.id), services(store.id)])
  const p = list.find((x) => x.id === id)
  if (!p) notFound()
  const joined = (await searchParams).joined === "1"
  return (
    <div className="bkp">
      <header className="bar"><a className="nm" href={`/store/${slug}`}>{store.name}</a><a className="bl" href={`/store/${slug}/book`}>All services</a></header>
      <div className="bk">
        <div className="bk-main">
          {joined ? (<><p className="k">Welcome</p><h1>You&rsquo;re a member.</h1><p className="mute">Your receipt is on its way by email. Book your first visit whenever you&rsquo;re ready.</p><p style={{ marginTop: 28 }}><a className="btn" href={`/store/${slug}/book`}>Book a visit</a></p></>)
            : <JoinPlan slug={slug} store={store.name} planId={p.id} price={usd(p.price_cents)} stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""} />}
        </div>
        <aside className="bk-side">
          <p className="k">Membership</p>
          <h2>{p.name}</h2>
          {p.description && <p className="mute">{p.description}</p>}
          {p.includes.map((i) => <div key={i.service_id} className="bk-line"><span>{menu.find((s) => s.id === i.service_id)?.name ?? "Service"}</span><span>{i.count} each time</span></div>)}
          <div className="bk-tot"><span>{EVERY[p.every] ?? "a month"}</span><b>{usd(p.price_cents)}</b></div>
          <p className="mute small">Renews until you cancel. Reply to any receipt to cancel.</p>
        </aside>
      </div>
      <style>{BK_CSS}</style>
    </div>
  )
}
