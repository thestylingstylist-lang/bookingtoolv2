import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { formatInTimeZone } from "date-fns-tz"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import { storeBySlug, usd } from "@/lib/store"
import { createAdminClient } from "@/lib/supabase/admin"
import { tzOf, type Appointment, placeFor, placeLine } from "@/lib/booking"
import { confirmDeposit } from "../actions"
import { BK_CSS } from "../book-css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "You're booked", robots: { index: false } }

export default async function Done({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ a?: string; session_id?: string }> }) {
  const { slug } = await params
  const { a: id, session_id } = await searchParams
  const store = await storeBySlug(slug)
  if (!store || !id) notFound()
  let a: Appointment | null = session_id ? await confirmDeposit(slug, id, session_id) : null
  if (!a) a = ((await createAdminClient().from("store_appointments").select("*").eq("id", id).eq("store_id", store.id).maybeSingle()).data as Appointment | null)
  if (!a) notFound()
  const tz = tzOf(store)
  const ok = a.status === "confirmed" || a.status === "done"
  const place = placeFor(store, a.service_id)
  const where = placeLine(place)
  return (
    <div className="bkp">
      <header className="bar"><a className="nm" href={`/store/${slug}`}>{store.name}</a><a className="bl" href={`/store/${slug}`}>Back to the store</a></header>
      <main className="wrap" style={{ maxWidth: 760 }}>
        <p className="k">{ok ? "Confirmed" : "Almost there"}</p>
        <h1>{ok ? "You're booked." : "Your deposit didn't go through."}</h1>
        <p style={{ fontSize: 18, margin: "18px 0 6px" }}>{a.service_name}</p>
        <p className="mute" style={{ margin: 0 }}>{formatInTimeZone(new Date(a.starts_at), tz, "EEEE, MMMM d 'at' h:mm a")}</p>
        {ok && <p className="mute" style={{ marginTop: 18 }}>{a.paid_cents ? `Deposit paid: ${usd(a.paid_cents)}. ${a.price_cents > a.paid_cents ? `${usd(a.price_cents - a.paid_cents)} at your visit.` : ""}` : `${usd(a.price_cents)}, paid at your visit.`} A confirmation is on its way by email.</p>}
        {ok && where && <div style={{ marginTop: 26 }}><p className="k" style={{ marginBottom: 6 }}>{where[0]}</p><p style={{ margin: 0, fontSize: 17 }}>{where[2] ? <a href={where[2]} target="_blank" rel="noreferrer" style={{ color: "inherit" }}>{where[1]}</a> : where[1]}</p>{place.note && <p className="mute" style={{ margin: "6px 0 0" }}>{place.note}</p>}</div>}
        {!ok && <p style={{ marginTop: 24 }}><a className="btn" href={`/store/${slug}/book/${a.service_id}`}>Try again</a></p>}
        {ok && <p style={{ marginTop: 32 }}><a className="btn line" href={`/store/${slug}/book`}>Book something else</a></p>}
      </main>
      <style>{BK_CSS}</style>
    </div>
  )
}
