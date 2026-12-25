// Buy a shipping label for one order: real carrier prices, charged to her card on file, label ready to print.
import Link from "next/link"
import { stripe } from "@/lib/stripe"
import { usd } from "@/lib/store"
import { shippoRates, shipFrom } from "@/lib/shipping"
import { ownerStore } from "../../../owner"
import Frame, { hint } from "../../../frame"
import { shopTabs } from "../../../tabs"
import { buyLabel } from "../../actions"
import SaveButton from "@/app/save-button"

const ERR: Record<string, string> = {
  card: "Add your card in Settings first (Your Marvberry plan). Labels are charged to that card.",
  charge: "Your card didn't go through. Update it in Settings under Manage billing, then try again.",
  label: "The carrier couldn't make that label, so nothing was charged. Try another option.",
  rate: "That price has expired. Pick an option again.",
  unpaid: "This payment is still processing. Wait until it shows Ready to ship.",
  done: "This order already has a label.",
}

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string; ok?: string }> }) {
  const store = await ownerStore()
  const { id } = await params
  const q = await searchParams
  const title = <Frame kicker="Shop" title="Shipping label" tabs={shopTabs("Orders")}><p className={hint}>Connect your payments in Settings first.</p></Frame>
  if (!store.stripe_account_id) return title
  const cs = await stripe().checkout.sessions.retrieve(id, { expand: ["line_items"] }, { stripeAccount: store.stripe_account_id })
  const sd = (cs as unknown as { collected_information?: { shipping_details?: { name?: string; address?: Record<string, string | null> } } }).collected_information?.shipping_details
  const a = sd?.address
  const to = a?.line1 ? { name: sd?.name ?? cs.customer_details?.name ?? "", street1: a.line1, street2: a.line2 ?? "", city: a.city ?? "", state: a.state ?? "", zip: a.postal_code ?? "" } : null
  const count = (cs.line_items?.data ?? []).filter((l) => !/^Shipping|gift/i.test(l.description ?? "")).length || 1
  const rates = to && !cs.metadata?.label_url ? await shippoRates(store, to, count, undefined, true) : null
  const line = "grid gap-1 border-t border-[#E3DFD9] py-5 md:grid-cols-[200px_1fr] md:gap-6"
  return (
    <Frame kicker="Shop" title="Shipping label" tabs={shopTabs("Orders")}>
      {q.ok && <p className="m-0 rounded-full bg-[#DDF5B5] px-5 py-3 text-[14px] text-lxink">Your label is ready, and we&rsquo;ve emailed them the tracking number.</p>}
      {q.e && ERR[q.e] && <p className="m-0 rounded-full bg-[#F8D2BE] px-5 py-3 text-[14px] text-lxink">{ERR[q.e]}</p>}
      <div>
        <div className={line}><span className="text-[11px] uppercase tracking-[.16em] text-lxsoft">Order</span><span className="text-[15px] text-lxink">{(cs.line_items?.data ?? []).map((l) => l.description).join(", ")}</span></div>
        <div className={line}><span className="text-[11px] uppercase tracking-[.16em] text-lxsoft">Ship to</span><span className="text-[15px] text-lxink">{to ? `${to.name} · ${to.street1}${to.street2 ? `, ${to.street2}` : ""}, ${to.city}, ${to.state} ${to.zip}` : "No address on this order."}</span></div>
        {cs.metadata?.label_url ? (
          <div className={line}>
            <span className="text-[11px] uppercase tracking-[.16em] text-lxsoft">Your label</span>
            <span className="flex flex-wrap items-center gap-5 text-[15px] text-lxink">
              <a href={cs.metadata.label_url} target="_blank" className="bg-lxink px-6 py-3 text-[13.5px] text-white no-underline">Print label</a>
              <span className="text-lxsoft">{cs.metadata.carrier}{cs.metadata.tracking ? ` · Tracking ${cs.metadata.tracking}` : ""}</span>
            </span>
          </div>
        ) : !shipFrom(store) ? (
          <p className={hint + " border-t border-[#E3DFD9] pt-5"}>Add your ships-from address in <Link href="/shop/manage/settings" className="text-lxink">Settings</Link> under Shipping, then come back.</p>
        ) : !rates ? (
          <p className={hint + " border-t border-[#E3DFD9] pt-5"}>Live carrier prices aren&rsquo;t available right now. You can still ship it yourself and tap Mark shipped on the order.</p>
        ) : (
          <form action={buyLabel.bind(null, id)} className={line}>
            <span className="text-[11px] uppercase tracking-[.16em] text-lxsoft">Choose a service</span>
            <span className="grid gap-0">
              {rates.map((r, i) => (
                <label key={r.id} className="flex cursor-pointer items-center gap-3 border-b border-[#EEEBE7] py-3 text-[14px] text-lxink">
                  <input type="radio" name="rate" value={r.id} defaultChecked={i === 0} className="h-4 w-4 accent-[#1F1E1C]" />
                  <span className="flex-1">{r.label}{r.days ? <span className="text-lxsoft"> · {r.days} business day{r.days === 1 ? "" : "s"}</span> : null}</span>
                  <b className="font-normal">{usd(r.cents + 50)}</b>
                </label>
              ))}
              <span className="mt-5 flex flex-wrap items-center gap-4">
                <SaveButton className="bg-lxink px-7 py-3 text-[13.5px] text-white">Buy label</SaveButton>
                <span className="text-[12.5px] text-lxsoft">Charged right away to your card on file, the same one you pay Marvberry with. Prices include 50&cent; to cover the card fee.</span>
              </span>
            </span>
          </form>
        )}
      </div>
      <Link href="/shop/manage/orders" className="text-[13px] text-lxsoft">&larr; Back to orders</Link>
    </Frame>
  )
}
