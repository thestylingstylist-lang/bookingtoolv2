// Shop emails: what customers receive, in her own words. Each shows how it will read.
import { ownerStore } from "../owner"
import Frame, { panel, hint } from "../frame"
import { shopTabs } from "../tabs"
import { saveEmails } from "../orders/actions"
import { DEFAULT_RETURNS } from "@/lib/returns"
import SaveButton from "@/app/save-button"

const field = "w-full rounded-[12px] border border-[#E3DFD9] bg-white px-3.5 py-3 text-[14px] leading-relaxed text-lxink"
const EMAILS = [
  { key: "thanks", name: "Thank you for your order", when: "Sent the moment someone buys. Their receipt and a button to the members' area come under your note.", fallback: "Thank you for your order. Here's your receipt." },
  { key: "manual", name: "Receipt for an order you put in", when: "Sent when you put in an order that's already paid.", fallback: "Thank you. Here's your receipt." },
  { key: "shipped", name: "It's on its way", when: "Sent when you mark an order shipped, with the tracking number if you add one.", fallback: "Thank you again. If anything isn't right when it arrives, just reply to this email." },
  { key: "refund", name: "Your refund", when: "Sent when you refund an order. We tell them the amount and that it takes 5 to 10 days to reach their card.", fallback: "If you have any questions, just reply to this email." },
] as const

export default async function Emails({ searchParams }: { searchParams: Promise<{ ok?: string }> }) {
  const store = await ownerStore()
  const { ok } = await searchParams
  return (
    <Frame kicker="Shop" title="Communication" tabs={shopTabs("Communication")}>
      <p className={hint}>These go out on their own. Write them the way you&rsquo;d say it, or leave a box empty to use ours. Replies come to you.</p>
      {ok && <div className="rounded-[16px] bg-[#E8F8C4] px-5 py-3 text-[14px]">Saved. Your next emails use your words.</div>}
      <form action={saveEmails} className="flex flex-col gap-5">
        {EMAILS.map((e) => (
          <section key={e.key} className={panel + " grid gap-5 py-6 lg:grid-cols-2"}>
            <div className="flex flex-col gap-2">
              <h3 className="m-0 font-lux text-[22px] font-normal">{e.name}</h3>
              <p className={hint}>{e.when}</p>
              <textarea name={e.key} rows={5} defaultValue={store.emails?.[e.key] ?? ""} placeholder={e.fallback} className={field + " mt-2"} />
            </div>
            <div className="rounded-[16px] bg-[#F6F4F0] p-5 text-[13.5px] leading-relaxed">
              <p className="m-0 text-[11px] uppercase tracking-[.18em] text-[#8a857d]">From {store.name}</p>
              <p className="m-0 mt-2 font-medium">{e.key === "refund" ? `Your refund from ${store.name}` : e.key === "shipped" ? `Your order from ${store.name} is on its way` : e.key === "manual" ? `Your receipt from ${store.name}` : `Thank you for your order from ${store.name}`}</p>
              <p className="m-0 mt-4">Hi Grace,</p>
              <p className="m-0 mt-3 whitespace-pre-line">{e.key === "refund" ? "We've refunded $15.00 to your card. It usually shows up in 5 to 10 days." : e.key === "shipped" ? "Good news: your order is on its way. Your tracking number is 9400 1000 0000." : (store.emails?.[e.key] || e.fallback)}</p>
              {(e.key === "refund" || e.key === "shipped") && <p className="m-0 mt-3 whitespace-pre-line">{store.emails?.refund || e.fallback}</p>}
              {e.key !== "refund" && e.key !== "shipped" && <div className="mt-4 flex justify-between border-y border-[#E3DFD9] py-2"><span>Covenant Counsel Journal</span><span>$15.00</span></div>}
              {e.key === "thanks" && <span className="mt-4 inline-block rounded-full bg-lxink px-4 py-2 text-[12px] text-white">Open the members&rsquo; area</span>}
            </div>
          </section>
        ))}
        <section className={panel + " grid gap-3 py-6"}>
          <div className="flex flex-wrap items-baseline justify-between gap-3"><h3 className="m-0 font-lux text-[22px] font-normal">Returns and refunds policy</h3><a href={`/store/${store.slug}/returns`} target="_blank" className="text-[13px] text-lxink">See it in your store</a></div>
          <p className={hint}>Linked at the bottom of your store. We started it for you. Change anything that doesn&rsquo;t fit how you work. Put a title on its own line, then a blank line between sections.</p>
          <textarea name="returns" rows={14} defaultValue={store.returns_policy ?? DEFAULT_RETURNS} className={field} />
        </section>
        <div><SaveButton className="rounded-full bg-lxink px-6 py-2.5 text-[13.5px] text-white">Save</SaveButton></div>
      </form>
    </Frame>
  )
}
