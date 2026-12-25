import StoreEditor from "@/app/admin/stores/[id]/editor"
import { usd } from "@/lib/store"
import { ownerStore } from "../owner"
import Frame from "../frame"
import { shopPlan } from "./billing"
import { referralCount } from "@/lib/referral"
import CopyLink from "./copy-link"
import { setOwnerPassword, hasOwnerPassword } from "./password"
import SaveButton from "@/app/save-button"

export default async function Page({ searchParams }: { searchParams: Promise<{ stripe?: string; billing?: string; pw?: string }> }) {
  const store = await ownerStore()
  const q = await searchParams
  const [plan, friends] = await Promise.all([shopPlan(store.id, (store.owner_email ?? "").toLowerCase()), referralCount(store.id, (store.owner_email ?? "").toLowerCase())])
  const invite = `https://www.marvberry.com/shop?ref=${store.slug}`
  const hasPw = await hasOwnerPassword(store.id)
  const PW: Record<string, [string, string]> = { saved: ["#DDF5B5", "Your password is saved. Next time, sign in with your email and password."], short: ["#F8D2BE", "Use at least 8 characters."], match: ["#F8D2BE", "The two passwords didn\u2019t match. Try again."], error: ["#F8D2BE", "That didn\u2019t save. Please try again."] }
  const date = (t?: number) => (t ? new Date(t * 1000).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "")
  return (
    <Frame kicker="Your store" title="Settings">
      {q.stripe === "connected" && store.stripe_account_id && <p className="m-0 rounded-full bg-[#DDF5B5] px-5 py-3 text-[14px] text-lxink">You&rsquo;re connected. Payments from your store now go straight to your bank.</p>}
      {q.stripe === "again" && !store.stripe_account_id && <p className="m-0 rounded-full bg-[#F8D2BE] px-5 py-3 text-[14px] text-lxink">Stripe wasn&rsquo;t connected that time. No problem: tap Connect Stripe to pick up where you left off.</p>}
      {q.billing === "done" && <p className="m-0 rounded-full bg-[#DDF5B5] px-5 py-3 text-[14px] text-lxink">Thank you. Your Marvberry Shop plan is active.</p>}
      <section className="rounded-2xl bg-white/85 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Your Marvberry plan</h2>
        <div className="mt-4 grid gap-6 md:grid-cols-2 md:items-end">
          <div className="grid gap-1 text-[14px]">
            <p className="m-0 font-lux text-[26px]">Marvberry Shop &middot; {usd(plan.amount ?? 999)} a month</p>
            {plan.status === "none" && <p className="m-0 text-[11px] uppercase tracking-[.16em] text-neutral-500">New Year&rsquo;s price</p>}
            {plan.status === "active" && <p className="m-0 text-neutral-600">{plan.ending ? `Ends ${date(plan.next)}` : `Active${plan.next ? ` · next payment ${date(plan.next)}` : ""}`}{plan.card ? ` · ${plan.card}` : ""}</p>}
            {plan.status === "past_due" && <p className="m-0 text-[#9A3B2E]">Your last payment didn&rsquo;t go through. Update your card to keep your store open.</p>}
            {plan.status === "canceled" && <p className="m-0 text-neutral-600">Your plan has ended. Start it again anytime.</p>}
            {plan.status === "none" && <p className="m-0 text-neutral-600">Add your card to start your plan. Your first payment is today, then once a month. Cancel anytime.</p>}
          </div>
          <div className="flex gap-3 md:justify-end">
            {plan.status === "active" || plan.status === "past_due"
              ? <a href="/shop/manage/settings/plan/manage" className="inline-flex h-12 items-center bg-[#1C1B1A] px-7 text-sm text-white">{plan.status === "past_due" ? "Update card" : "Manage billing"}</a>
              : <a href="/shop/plan" className="inline-flex h-12 items-center bg-[#1C1B1A] px-7 text-sm text-white">Add card and start</a>}
          </div>
        </div>
        <p className="mb-0 mt-4 text-[12px] text-neutral-500">This is your plan with Marvberry. It&rsquo;s separate from your store&rsquo;s sales, which go straight to your own bank.</p>
      </section>
      <section className="rounded-2xl bg-white/85 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Invite friends to Marvberry</h2>
        <div className="mt-4 grid gap-6 md:grid-cols-2 md:items-center">
          <div className="grid gap-1 text-[14px]">
            <p className="m-0 font-lux text-[24px]">Get a free month for every friend</p>
            <p className="m-0 text-neutral-600">Share your link. When a friend opens their own store and stays two months, your next month is free. Five friends, five free months.</p>
            {friends > 0 && <p className="m-0 mt-1 text-neutral-600">{friends} {friends === 1 ? "friend has" : "friends have"} joined so far. Thank you.</p>}
          </div>
          <CopyLink url={invite} />
        </div>
      </section>
      <section className="rounded-2xl bg-white/85 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Your password</h2>
        {q.pw && PW[q.pw] && <p className="mb-0 mt-3 rounded-full px-5 py-2.5 text-[14px] text-lxink" style={{ background: PW[q.pw][0] }}>{PW[q.pw][1]}</p>}
        <form action={setOwnerPassword} className="mt-4 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <label className="grid gap-1 text-xs font-medium text-neutral-600">{hasPw ? "New password" : "Choose a password"}<input name="password" type="password" minLength={8} required autoComplete="new-password" className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" /></label>
          <label className="grid gap-1 text-xs font-medium text-neutral-600">Type it again<input name="again" type="password" minLength={8} required autoComplete="new-password" className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" /></label>
          <SaveButton className="h-10 rounded-lg bg-neutral-900 px-5 text-sm text-white">{hasPw ? "Change password" : "Save password"}</SaveButton>
        </form>
        <p className="mb-0 mt-3 text-[12px] text-neutral-500">{hasPw ? "You can sign in with your email and password, Google, or an emailed link." : "Set one so you can sign in with your email and password. Google and the emailed link still work too."} At least 8 characters.</p>
      </section>
      <StoreEditor id={store.id} owner part="settings" />
    </Frame>
  )
}
