import { usd } from "@/lib/store"
import { ownerStore } from "../../../owner"
import Frame from "../../../frame"
import { shopPlan, planInvoices, cancelPlan, keepPlan } from "../../billing"
import CardChange from "./card"

const date = (t?: number) => (t ? new Date(t * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "")

export default async function Page({ searchParams }: { searchParams: Promise<{ done?: string; confirm?: string }> }) {
  const store = await ownerStore()
  const q = await searchParams
  const [plan, invoices] = await Promise.all([shopPlan(store.id, (store.owner_email ?? "").toLowerCase()), planInvoices()])
  const line = "grid gap-1 border-t border-[#E3DFD9] py-5 md:grid-cols-[220px_1fr_auto] md:items-center md:gap-6"
  return (
    <Frame kicker="Settings" title="Manage your plan">
      {q.done === "card" && <p className="m-0 rounded-full bg-[#DDF5B5] px-5 py-3 text-[14px] text-lxink">Your new card is saved. It&rsquo;s used for every payment from now on.</p>}
      {q.done === "cancelled" && <p className="m-0 rounded-full bg-[#F8D2BE] px-5 py-3 text-[14px] text-lxink">Your plan will end on {date(plan.next)}. Everything stays open until then.</p>}
      {q.done === "kept" && <p className="m-0 rounded-full bg-[#DDF5B5] px-5 py-3 text-[14px] text-lxink">You&rsquo;re staying. Your plan carries on as normal.</p>}
      <div>
        <div className={line}>
          <span className="text-[11px] uppercase tracking-[.16em] text-lxsoft">Your plan</span>
          <span className="text-[15px] text-lxink">Marvberry Shop &middot; {usd(plan.amount ?? 999)} a month<span className="block text-[13px] text-lxsoft">{plan.status === "active" ? (plan.ending ? `Ends ${date(plan.next)}` : `Next payment ${date(plan.next)}`) : plan.status === "past_due" ? "Your last payment didn\u2019t go through. Update your card below." : "Not active"}</span></span>
          <a href="/shop/manage/settings" className="text-[13px] text-lxsoft">Back to Settings</a>
        </div>
        <div className={line}>
          <span className="text-[11px] uppercase tracking-[.16em] text-lxsoft">Card</span>
          <span className="text-[15px] text-lxink">{plan.card ?? "No card on file"}</span>
          <span />
        </div>
        {plan.status !== "none" && plan.status !== "canceled" && <div className="border-t border-[#E3DFD9] py-5"><CardChange stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""} /></div>}
        <div className={line}>
          <span className="text-[11px] uppercase tracking-[.16em] text-lxsoft">Payments</span>
          <span className="grid gap-2">
            {invoices.length === 0 ? <span className="text-[14px] text-lxsoft">No payments yet.</span> : invoices.map((v) => (
              <span key={v.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 text-[14px] text-lxink">
                <span className="w-40">{date(v.when)}</span><span className="w-20">{usd(v.amount)}</span><span className="w-20 text-lxsoft">{v.paid ? "Paid" : "Not paid"}</span>
                {v.pdf && <a href={v.pdf} className="text-[13px] text-lxsoft underline">Receipt</a>}
              </span>
            ))}
          </span>
          <span />
        </div>
        {plan.status === "active" && (
          <div className={line}>
            <span className="text-[11px] uppercase tracking-[.16em] text-lxsoft">{plan.ending ? "Changed your mind?" : "Cancel"}</span>
            <span className="text-[14px] text-lxsoft">{plan.ending ? "Keep your plan and nothing changes." : q.confirm ? `Your store, community and booking stay open until ${date(plan.next)}, then close. Are you sure?` : "You can cancel any time. Everything stays open until the end of the month you paid for."}</span>
            {plan.ending
              ? <form action={keepPlan}><button className="bg-lxink px-6 py-3 text-[13.5px] text-white">Keep my plan</button></form>
              : q.confirm
                ? <span className="flex gap-3"><form action={cancelPlan}><button className="bg-[#9A3B2E] px-6 py-3 text-[13.5px] text-white">Yes, cancel</button></form><a href="?" className="px-4 py-3 text-[13.5px] text-lxink">No, keep it</a></span>
                : <a href="?confirm=1" className="text-[13.5px] text-lxink underline">Cancel my plan</a>}
          </div>
        )}
      </div>
    </Frame>
  )
}
