import Link from "next/link"
import { formatInTimeZone } from "date-fns-tz"
import { usd } from "@/lib/store"
import { recentOrders, abandonedCarts, type Order } from "../overview"
import { ownerStore } from "../owner"
import Frame, { flat, hint } from "../frame"
import { shopTabs } from "../tabs"
import Manual from "./manual"
import { refundOrder, markShipped } from "./actions"
import { stripe } from "@/lib/stripe"

const V = ["all", "drafts", "labels", "abandoned", "money"] as const

export default async function Orders({ searchParams }: { searchParams: Promise<{ v?: string; ok?: string; e?: string }> }) {
  const store = await ownerStore()
  const v = (V as readonly string[]).includes((await searchParams).v ?? "") ? (await searchParams).v! : "all"
  const [orders, carts] = await Promise.all([v === "all" ? recentOrders(store, 50) : Promise.resolve(null), abandonedCarts(store)])
  const recentCarts = (carts ?? []).filter((c) => !c.status.startsWith("Came back and paid") && Date.now() - c.when.getTime() < 14 * 86400000).length
  const pills = [
    { href: "?v=all", label: "All orders", on: v === "all" },
    { href: "?v=drafts", label: "Manual orders", on: v === "drafts" },
    { href: "?v=labels", label: "Shipping labels", on: v === "labels" },
    { href: "?v=abandoned", label: "Abandoned carts", on: v === "abandoned", count: recentCarts, tone: "green" as const },
    { href: "?v=money", label: "Transactions", on: v === "money" },
  ]
  const list = v === "all" ? orders : v === "abandoned" ? carts : []
  return (
    <Frame kicker="Shop" title="Orders" tabs={shopTabs("Orders")} pills={pills} action={v !== "drafts" ? <a href="?v=drafts" className="inline-flex rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline">+ Put in an order</a> : undefined}>
      {v === "drafts" ? (
        <Manual store={store} ok={(await searchParams).ok} e={(await searchParams).e} />
      ) : v === "money" ? (
        <Money store={store} />
      ) : v === "labels" ? (
        <div className="py-2"><p className="m-0 font-lux text-[22px]">No shipping labels</p><p className={hint + " mt-1"}>When you sell something you mail yourself, its label shows here. Downloads, memberships and books on Amazon never need one.</p></div>
      ) : !store.stripe_account_id ? (
        <div className="py-2"><p className={hint}>Connect your payments in <a href="/shop/manage/settings" className="text-lxink">Settings</a>, and every order shows up here.</p></div>
      ) : (
        <>
          {(await searchParams).ok === "refunded" && <div className="rounded-[16px] bg-[#E8F8C4] px-5 py-3 text-[14px]">Refunded. The money goes back to their card in 5 to 10 days.</div>}
          {(await searchParams).ok === "shipped" && <div className="rounded-[16px] bg-[#E8F8C4] px-5 py-3 text-[14px]">Marked shipped. We&rsquo;ve emailed them that it&rsquo;s on its way.</div>}
          {(await searchParams).e === "unpaid" && <div className="rounded-[16px] bg-[#F8D2BE] px-5 py-3 text-[14px]">That payment is still processing. Wait until it shows Ready to ship before you send it.</div>}
          {(await searchParams).e === "refund" && <div className="rounded-[16px] bg-[#F8D2BE] px-5 py-3 text-[14px]">That refund didn&rsquo;t go through. Try again, or refund it from your Stripe dashboard.</div>}
          <Table refundable={v === "all"} rows={list ?? []} empty={v === "abandoned" ? "No unfinished carts. When someone starts checkout and leaves, they show here so you can reach out." : "No orders yet. They'll appear here the moment someone buys."} />
          <p className={hint}>{v === "abandoned" ? "These people started checking out and didn't finish. A kind note often brings them back." : "Downloads and memberships go out on their own. Orders you mail show Processing until the payment clears, then Ready to ship. Never send before that."}</p>
        </>
      )}
    </Frame>
  )
}

function Table({ rows, empty, refundable }: { rows: Order[]; empty: string; refundable?: boolean }) {
  return (
    <div className={flat}>
      <div className="hidden grid-cols-[160px_1.2fr_2fr_110px_220px] gap-4 py-4 text-[11px] uppercase tracking-[.16em] text-[#8a857d] md:grid"><span>Date</span><span>Customer</span><span>Items</span><span>Total</span><span>Status</span></div>
      {rows.length === 0 && <p className={hint + " border-t border-[#EEEBE7] py-5"}>{empty}</p>}
      {rows.map((o) => (
        <div key={o.id} className="grid gap-1 border-t border-[#EEEBE7] py-4 text-[14px] md:grid-cols-[160px_1.2fr_2fr_110px_220px] md:items-center md:gap-4">
          <span className="text-lxsoft">{formatInTimeZone(o.when, "America/New_York", "MMM d, h:mm a")}</span>
          <span className="font-medium">{o.who}</span>
          <span>{o.items}{o.address && <span className="mt-1 block text-[12.5px] text-lxsoft">Ship to: {o.address}</span>}</span>
          <span>{usd(o.total)}</span>
          <span className="inline-flex items-center gap-2 text-[13px]"><i className={"h-2 w-2 rounded-full " + (o.status === "Didn't finish" || o.status === "Ready to ship" ? "bg-[#9BD63A]" : o.status === "Processing" ? "bg-[#E8B24A]" : o.refunded ? "bg-[#CFCAC2]" : "bg-lxink")} />{o.status}
            {refundable && o.status === "Ready to ship" && <Link href={`/shop/manage/orders/label/${o.id}`} className="ml-auto rounded-full border border-lxink px-3 py-1 text-[12px] text-lxink no-underline">Buy label</Link>}
            {o.label && <a href={o.label} target="_blank" className="ml-auto text-[12.5px] text-lxsoft underline">Print label</a>}
            {o.ship && <a href={`/shop/manage/orders/slip/${o.id}`} target="_blank" className={(o.label || (refundable && o.status === "Ready to ship") ? "" : "ml-auto ") + "text-[12.5px] text-lxsoft underline"}>Packing slip</a>}
            {refundable && o.status === "Ready to ship" && (
              <details className="relative">
                <summary className="cursor-pointer list-none rounded-full bg-lxink px-3 py-1 text-[12px] text-white">Mark shipped</summary>
                <form action={markShipped.bind(null, o.id)} className="absolute right-0 z-10 mt-2 w-64 rounded-[14px] bg-white p-4 text-[13px] shadow-[0_10px_30px_rgba(31,30,28,.12)]">
                  <label className="grid gap-1 text-[12px] text-lxsoft">Tracking number (optional)<input name="tracking" className="rounded-[10px] border border-[#E3DFD9] px-3 py-2 text-[13px] text-lxink" /></label>
                  <button className="mt-3 rounded-full bg-lxink px-4 py-2 text-[12.5px] text-white">Shipped. Tell them.</button>
                </form>
              </details>
            )}
            {refundable && !o.refunded && o.total > 0 && (
              <details className="relative ml-auto">
                <summary className="cursor-pointer list-none text-[12.5px] text-lxsoft underline">Refund</summary>
                <form action={refundOrder.bind(null, o.id)} className="absolute right-0 z-10 mt-2 w-64 rounded-[14px] bg-white p-4 text-[13px] shadow-[0_10px_30px_rgba(31,30,28,.12)]">
                  <p className="m-0 mb-3">Refund {usd(o.total)} to {o.who}?{o.status.startsWith("Member") ? " Their membership stops too." : ""}</p>
                  <button className="rounded-full bg-lxink px-4 py-2 text-[12.5px] text-white">Yes, refund it</button>
                </form>
              </details>
            )}
          </span>
        </div>
      ))}
    </div>
  )
}

// Every movement of money: sales in, refunds out, Stripe's fee, and payouts to her bank.
async function Money({ store }: { store: { stripe_account_id: string | null } }) {
  let rows: { id: string; when: Date; what: string; amount: number; fee: number; net: number; payout?: boolean }[] = []
  // No Stripe connected means no money to show. Never read any other account.
  if (!store.stripe_account_id) return <div className="py-2"><p className={hint}>Connect your payments in <a href="/shop/manage/settings" className="text-lxink">Settings</a>, and your money shows up here.</p></div>
  try {
    const list = await stripe().balanceTransactions.list({ limit: 50 }, { stripeAccount: store.stripe_account_id })
    const NAME: Record<string, string> = { charge: "Sale", payment: "Sale", refund: "Refund", payment_refund: "Refund", payout: "Paid to your bank", stripe_fee: "Stripe fee", adjustment: "Adjustment" }
    // A payout leaves her Stripe balance for her bank: it's her money arriving, so show it as money in, not a loss.
    rows = list.data.map((t) => { const out = t.type === "payout"; return { id: t.id, when: new Date(t.created * 1000), what: NAME[t.type] ?? t.type.replace(/_/g, " "), amount: out ? -t.amount : t.amount, fee: t.fee, net: out ? -t.net : t.net, payout: out } })
  } catch (e) { console.error("[transactions]", e) }
  const money = (c: number) => `${c < 0 ? "−" : ""}${usd(Math.abs(c))}`
  return (
    <>
      <div className={flat}>
        <div className="hidden grid-cols-[160px_1.5fr_1fr_1fr_1fr] gap-4 py-4 text-[11px] uppercase tracking-[.16em] text-[#8a857d] md:grid"><span>Date</span><span>What</span><span>Amount</span><span>Fee</span><span>You get</span></div>
        {rows.length === 0 && <p className={hint + " border-t border-[#EEEBE7] py-5"}>No money has moved yet. Sales, refunds and payouts to your bank show here.</p>}
        {rows.map((r) => (
          <div key={r.id} className="grid gap-1 border-t border-[#EEEBE7] py-4 text-[14px] md:grid-cols-[160px_1.5fr_1fr_1fr_1fr] md:items-center md:gap-4">
            <span className="text-lxsoft">{formatInTimeZone(r.when, "America/New_York", "MMM d, h:mm a")}</span>
            <span className="font-medium">{r.what}</span>
            <span>{money(r.amount)}</span>
            <span className="text-lxsoft">{r.fee ? money(-r.fee) : "—"}</span>
            <span className={r.net < 0 ? "text-lxsoft" : ""}>{r.payout ? `${money(r.net)} to your bank` : money(r.net)}</span>
          </div>
        ))}
      </div>
      <p className={hint}>&ldquo;You get&rdquo; is what&rsquo;s left after Stripe&rsquo;s fee. Payouts are when Stripe sends your money to your bank.</p>
    </>
  )
}
