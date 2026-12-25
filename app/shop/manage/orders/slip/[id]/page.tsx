// A packing slip to print and put in the box: who it's for, what's inside, and a thank-you.
import type { Metadata } from "next"
import { formatInTimeZone } from "date-fns-tz"
import { stripe } from "@/lib/stripe"
import { ownerStore } from "../../../owner"
import PrintButton from "./print"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Packing slip", robots: { index: false } }

export default async function Slip({ params }: { params: Promise<{ id: string }> }) {
  const store = await ownerStore()
  const { id } = await params
  if (!store.stripe_account_id) return <p style={{ padding: 40 }}>Connect your payments in Settings first.</p>
  const cs = await stripe().checkout.sessions.retrieve(id, { expand: ["line_items"] }, { stripeAccount: store.stripe_account_id })
  const sd = (cs as unknown as { collected_information?: { shipping_details?: { name?: string; address?: Record<string, string | null> } } }).collected_information?.shipping_details
  const a = sd?.address
  const name = sd?.name ?? cs.customer_details?.name ?? ""
  const items = (cs.line_items?.data ?? []).filter((l) => !/^Shipping|gift/i.test(l.description ?? ""))
  const k: React.CSSProperties = { fontSize: 10, letterSpacing: ".18em", textTransform: "uppercase", color: "#8B867E", margin: "0 0 8px" }
  return (
    <main style={{ maxWidth: 720, margin: "0 auto", padding: "56px 40px", fontFamily: "Jost, system-ui, sans-serif", color: "#22201D", fontSize: 14 }}>
      <style>{`@media print{.np{display:none}@page{margin:16mm}}body{margin:0;background:#fff}`}</style>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "1px solid #E4E2DC", paddingBottom: 24 }}>
        {store.logo_url ? <img src={store.logo_url} alt={store.name} style={{ maxHeight: 48, maxWidth: 200 }} /> : <b style={{ fontFamily: "Georgia, serif", fontSize: 24, fontWeight: 400 }}>{store.name}</b>}
        <div style={{ textAlign: "right" }}><p style={k}>Packing slip</p><span>{formatInTimeZone(new Date(cs.created * 1000), "America/New_York", "MMMM d, yyyy")}</span><br /><span style={{ color: "#8B867E", fontSize: 12 }}>Order {id.slice(-8).toUpperCase()}</span></div>
      </div>
      <div style={{ padding: "28px 0", borderBottom: "1px solid #E4E2DC" }}>
        <p style={k}>Ship to</p>
        <div style={{ lineHeight: 1.6 }}>{name}<br />{a?.line1}{a?.line2 ? <><br />{a.line2}</> : null}<br />{a?.city}, {a?.state} {a?.postal_code}</div>
      </div>
      <div style={{ padding: "28px 0" }}>
        <p style={k}>In this box</p>
        {items.map((l) => (
          <div key={l.id} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: "1px solid #EEEBE7" }}><span>{l.description}</span><span>× {l.quantity ?? 1}</span></div>
        ))}
      </div>
      <p style={{ fontFamily: "Georgia, serif", fontSize: 20, margin: "24px 0 4px" }}>Thank you for your order.</p>
      <p style={{ color: "#8B867E", margin: 0 }}>With love, {store.name}</p>
      <div className="np" style={{ marginTop: 40 }}><PrintButton /></div>
    </main>
  )
}
