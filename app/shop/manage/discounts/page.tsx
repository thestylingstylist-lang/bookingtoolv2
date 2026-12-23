import { stripe } from "@/lib/stripe"
import { ownerStore } from "../owner"
import Frame, { panel, hint } from "../frame"
import { createDiscount, endDiscount } from "./actions"

const field = "rounded-[12px] border border-[#E3DFD9] bg-white px-3.5 py-2.5 text-[14px]"

export default async function Discounts() {
  const store = await ownerStore()
  let codes: { id: string; code: string; label: string; used: number }[] = []
  if (store.stripe_account_id) {
    try {
      const list = await stripe().promotionCodes.list({ active: true, limit: 50 }, { stripeAccount: store.stripe_account_id })
      codes = list.data.map((p) => ({ id: p.id, code: p.code, label: p.metadata?.label ?? "", used: p.times_redeemed }))
    } catch (e) { console.error("[discounts]", e) }
  }
  return (
    <Frame kicker="Shop" title="Discounts">
      {!store.stripe_account_id ? (
        <div className={panel}><p className={hint}>Connect your payments in <a href="/shop/manage/settings" className="text-lxink">Settings</a>, then you can make discount codes here.</p></div>
      ) : (
        <>
          <form action={createDiscount} className={panel + " flex flex-wrap items-end gap-3"}>
            <label className="grid gap-1 text-[12px] text-lxsoft">Code<input name="code" required placeholder="WELCOME10" className={field + " w-44 uppercase"} /></label>
            <label className="grid gap-1 text-[12px] text-lxsoft">Off<input name="value" required inputMode="decimal" placeholder="10" className={field + " w-24"} /></label>
            <label className="grid gap-1 text-[12px] text-lxsoft">As<select name="kind" className={field}><option value="percent">% off</option><option value="amount">$ off</option></select></label>
            <button className="rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white">Make the code</button>
            <p className={hint + " basis-full"}>Customers type the code at checkout. It takes the amount off their first payment.</p>
          </form>
          <div className={panel + " py-2"}>
            {codes.length === 0 && <p className={hint + " py-4"}>No codes yet.</p>}
            {codes.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center gap-4 border-t border-[#EEEBE7] py-4 first:border-0">
                <b className="font-mono text-[15px] tracking-wider">{c.code}</b>
                <span className="text-[14px]">{c.label}</span>
                <span className="text-[13px] text-lxsoft">Used {c.used} {c.used === 1 ? "time" : "times"}</span>
                <form action={endDiscount.bind(null, c.id)} className="ml-auto"><button className="text-[13px] text-lxsoft underline">End this code</button></form>
              </div>
            ))}
          </div>
        </>
      )}
    </Frame>
  )
}
