// Manual orders: the form to put one in, then the ones she's made, paid or waiting.
import { formatInTimeZone } from "date-fns-tz"
import { stripe } from "@/lib/stripe"
import { storeProducts, usd, type Store } from "@/lib/store"
import { panel, hint } from "../frame"
import { createManualOrder } from "./actions"

const field = "w-full rounded-[12px] border border-[#E3DFD9] bg-white px-3.5 py-2.5 text-[14px] text-lxink"
const lab = "grid gap-1.5 text-[12px] text-lxsoft"
const MSG: Record<string, string> = {
  receipt: "Done. The order is saved and their receipt is on its way.",
  link: "Done. Stripe has emailed them a link to pay. It shows as paid here once they do.",
  stripe: "Connect your payments in Settings first.",
  email: "That email doesn't look right. Check it and try again.",
  items: "Pick at least one product, or type an item with an amount of 50¢ or more.",
}

export default async function Manual({ store, ok, e }: { store: Store; ok?: string; e?: string }) {
  const products = (await storeProducts(store.id, true)).filter((p) => p.price_cents > 0 && p.kind !== "membership")
  let list: { id: string; when: Date; who: string; total: number; status: string; url: string | null }[] = []
  if (store.stripe_account_id) {
    try {
      const inv = await stripe().invoices.list({ limit: 30 }, { stripeAccount: store.stripe_account_id })
      list = inv.data.filter((i) => i.metadata?.source === "manual").map((i) => ({ id: i.id!, when: new Date(i.created * 1000), who: i.customer_name || i.customer_email || "A customer", total: i.total, status: i.status === "paid" ? "Paid" : i.status === "open" ? "Waiting to be paid" : i.status ?? "", url: i.hosted_invoice_url ?? null }))
    } catch (err) { console.error("[manual orders]", err) }
  }
  return (
    <>
      {(ok || e) && <div className={"rounded-[16px] px-5 py-3 text-[14px] " + (ok ? "bg-[#E8F8C4]" : "bg-[#F8D2BE]")}>{MSG[ok ?? e ?? ""]}</div>}
      <form action={createManualOrder} className={panel + " grid gap-4 py-6 sm:grid-cols-2"}>
        <div className="sm:col-span-2"><h3 className="m-0 font-lux text-[24px] font-normal">Put in an order</h3><p className={hint + " mt-1"}>For a sale you made yourself, like at an event, or something you&rsquo;re sending someone.</p></div>
        <label className={lab}>Their name<input name="name" className={field} /></label>
        <label className={lab}>Their email<input name="email" type="email" required className={field} /></label>
        {products.length > 0 && (
          <div className={lab + " sm:col-span-2"}>What they bought
            <div className="flex flex-wrap gap-2">{products.map((p) => <label key={p.id} className="flex cursor-pointer items-center gap-2 rounded-full bg-[#F4F2EF] px-3.5 py-2 text-[13px] text-lxink has-[:checked]:bg-lxink has-[:checked]:text-white"><input type="checkbox" name="product" value={p.id} className="sr-only" />{p.title} · {usd(p.price_cents)}</label>)}</div>
          </div>
        )}
        <label className={lab}>Something else (optional)<input name="item" placeholder="Speaking gift, custom order…" className={field} /></label>
        <label className={lab}>Its amount<input name="amount" inputMode="decimal" placeholder="25.00" className={field} /></label>
        <fieldset className="grid gap-2 sm:col-span-2">
          <legend className="mb-1.5 text-[12px] text-lxsoft">Have they paid?</legend>
          <label className="flex items-center gap-2 text-[14px]"><input type="radio" name="paid" value="yes" defaultChecked />Yes, they paid me already. Send them a receipt.</label>
          <label className="flex items-center gap-2 text-[14px]"><input type="radio" name="paid" value="no" />Not yet. Email them a link to pay.</label>
        </fieldset>
        <div className="sm:col-span-2"><button className="rounded-full bg-lxink px-6 py-2.5 text-[13.5px] text-white">Save the order</button></div>
      </form>
      <div className={panel + " py-2"}>
        {list.length === 0 && <p className={hint + " py-5"}>No manual orders yet.</p>}
        {list.map((o) => (
          <div key={o.id} className="grid gap-1 border-t border-[#EEEBE7] py-4 text-[14px] first:border-0 md:grid-cols-[160px_1.5fr_110px_1fr] md:items-center md:gap-4">
            <span className="text-lxsoft">{formatInTimeZone(o.when, "America/New_York", "MMM d, h:mm a")}</span>
            <span className="font-medium">{o.who}</span>
            <span>{usd(o.total)}</span>
            <span className="inline-flex items-center gap-2 text-[13px]"><i className={"h-2 w-2 rounded-full " + (o.status === "Paid" ? "bg-lxink" : "bg-[#9BD63A]")} />{o.status}{o.url && o.status !== "Paid" ? <a href={o.url} target="_blank" className="ml-2 text-lxsoft underline">Their link</a> : null}</span>
          </div>
        ))}
      </div>
    </>
  )
}
