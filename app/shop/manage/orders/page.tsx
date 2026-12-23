import { formatInTimeZone } from "date-fns-tz"
import { usd } from "@/lib/store"
import { recentOrders, abandonedCarts, type Order } from "../overview"
import { ownerStore } from "../owner"
import Frame, { panel, hint } from "../frame"
import { shopTabs } from "../tabs"
import Manual from "./manual"
import { refundOrder } from "./actions"

const V = ["all", "drafts", "labels", "abandoned"] as const

export default async function Orders({ searchParams }: { searchParams: Promise<{ v?: string; ok?: string; e?: string }> }) {
  const store = await ownerStore()
  const v = (V as readonly string[]).includes((await searchParams).v ?? "") ? (await searchParams).v! : "all"
  const [orders, carts] = await Promise.all([v === "all" ? recentOrders(store, 50) : Promise.resolve(null), abandonedCarts(store)])
  const recentCarts = (carts ?? []).filter((c) => Date.now() - c.when.getTime() < 14 * 86400000).length
  const pills = [
    { href: "?v=all", label: "All orders", on: v === "all" },
    { href: "?v=drafts", label: "Manual orders", on: v === "drafts" },
    { href: "?v=labels", label: "Shipping labels", on: v === "labels" },
    { href: "?v=abandoned", label: "Abandoned carts", on: v === "abandoned", count: recentCarts, tone: "green" as const },
  ]
  const list = v === "all" ? orders : v === "abandoned" ? carts : []
  return (
    <Frame kicker="Shop" title="Orders" tabs={shopTabs("Orders")} pills={pills} action={v !== "drafts" ? <a href="?v=drafts" className="inline-flex rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline">+ Put in an order</a> : undefined}>
      {v === "drafts" ? (
        <Manual store={store} ok={(await searchParams).ok} e={(await searchParams).e} />
      ) : v === "labels" ? (
        <div className={panel}><p className="m-0 font-lux text-[22px]">No shipping labels</p><p className={hint + " mt-1"}>When you sell something you mail yourself, its label shows here. Downloads, memberships and books on Amazon never need one.</p></div>
      ) : !store.stripe_account_id ? (
        <div className={panel}><p className={hint}>Connect your payments in <a href="/shop/manage/settings" className="text-lxink">Settings</a>, and every order shows up here.</p></div>
      ) : (
        <>
          {(await searchParams).ok === "refunded" && <div className="rounded-[16px] bg-[#E8F8C4] px-5 py-3 text-[14px]">Refunded. The money goes back to their card in 5 to 10 days.</div>}
          {(await searchParams).e === "refund" && <div className="rounded-[16px] bg-[#F8D2BE] px-5 py-3 text-[14px]">That refund didn&rsquo;t go through. Try again, or refund it from your Stripe dashboard.</div>}
          <Table refundable={v === "all"} rows={list ?? []} empty={v === "abandoned" ? "No unfinished carts. When someone starts checkout and leaves, they show here so you can reach out." : "No orders yet. They'll appear here the moment someone buys."} />
          <p className={hint}>{v === "abandoned" ? "These people started checking out and didn't finish. A kind note often brings them back." : "Downloads and memberships go out on their own. You only step in when a dot is green."}</p>
        </>
      )}
    </Frame>
  )
}

function Table({ rows, empty, refundable }: { rows: Order[]; empty: string; refundable?: boolean }) {
  return (
    <div className={panel + " py-2"}>
      <div className="hidden grid-cols-[160px_1.2fr_2fr_110px_220px] gap-4 py-4 text-[11px] uppercase tracking-[.16em] text-[#8a857d] md:grid"><span>Date</span><span>Customer</span><span>Items</span><span>Total</span><span>Status</span></div>
      {rows.length === 0 && <p className={hint + " border-t border-[#EEEBE7] py-5"}>{empty}</p>}
      {rows.map((o) => (
        <div key={o.id} className="grid gap-1 border-t border-[#EEEBE7] py-4 text-[14px] md:grid-cols-[160px_1.2fr_2fr_110px_220px] md:items-center md:gap-4">
          <span className="text-lxsoft">{formatInTimeZone(o.when, "America/New_York", "MMM d, h:mm a")}</span>
          <span className="font-medium">{o.who}</span>
          <span>{o.items}</span>
          <span>{usd(o.total)}</span>
          <span className="inline-flex items-center gap-2 text-[13px]"><i className={"h-2 w-2 rounded-full " + (o.status === "Didn't finish" ? "bg-[#9BD63A]" : o.refunded ? "bg-[#CFCAC2]" : "bg-lxink")} />{o.status}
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
