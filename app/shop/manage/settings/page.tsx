import StoreEditor from "@/app/admin/stores/[id]/editor"
import { usd } from "@/lib/store"
import { ownerStore } from "../owner"
import Frame from "../frame"
import { shopPlan } from "./billing"
import { referralCount } from "@/lib/referral"
import CopyLink from "./copy-link"
import { setOwnerPassword, hasOwnerPassword, changeOwnerEmail } from "./password"
import { startTwoStep, confirmTwoStep, turnOffTwoStep } from "./two-step"
import { ownerAuth, otpUrl } from "@/lib/owner-2fa"
import QRCode from "qrcode"
import SaveButton from "@/app/save-button"

export default async function Page({ searchParams }: { searchParams: Promise<{ stripe?: string; billing?: string; pw?: string; tfa?: string; em?: string }> }) {
  const store = await ownerStore()
  const q = await searchParams
  const [plan, friends] = await Promise.all([shopPlan(store.id, (store.owner_email ?? "").toLowerCase()), referralCount(store.id, (store.owner_email ?? "").toLowerCase())])
  const invite = `https://www.marvberry.com/shop?ref=${store.slug}`
  const hasPw = await hasOwnerPassword(store.id)
  const giftUntil = await (await import("@/lib/gifts")).giftFreeUntil(store.id)
  const tfa = await ownerAuth(store.id)
  const scanUrl = !tfa.secret && tfa.pending ? otpUrl(store.owner_email ?? store.name, tfa.pending) : null
  const qr = scanUrl ? await QRCode.toDataURL(scanUrl, { margin: 1, width: 180, color: { dark: "#1C1B1A", light: "#FBFAF8" } }) : null
  const TFA: Record<string, [string, string]> = { on: ["#DDF5B5", "Two-step sign-in is on. Next time, you\u2019ll enter a code from your app after signing in."], off: ["#ECE9E4", "Two-step sign-in is off."], wrong: ["#F8D2BE", "That code didn\u2019t match. Try the newest code in your app."], error: ["#F8D2BE", "That didn\u2019t save. Please try again."] }
  const PW: Record<string, [string, string]> = { saved: ["#DDF5B5", "Your password is saved. Next time, sign in with your email and password."], short: ["#F8D2BE", "Use at least 8 characters."], match: ["#F8D2BE", "The two passwords didn\u2019t match. Try again."], error: ["#F8D2BE", "That didn\u2019t save. Please try again."] }
  const EM: Record<string, [string, string]> = { saved: ["#DDF5B5", "Sign-in email changed. We sent that address a link to open the store."], match: ["#F8D2BE", "The two emails didn\u2019t match. Try again."], invalid: ["#F8D2BE", "That doesn\u2019t look like an email address."], same: ["#ECE9E4", "That\u2019s already the sign-in email."], taken: ["#F8D2BE", "Another store already signs in with that email. Use a different one, or ask us to move it."], error: ["#F8D2BE", "That didn\u2019t save. Try again in a minute."] }
  const field = "rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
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
            {plan.status === "none" && (giftUntil ? <p className="m-0 text-neutral-600">Your gift covers your plan until {giftUntil.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}. Add your card any time before then. Nothing is charged until your gift ends.</p> : <p className="m-0 text-neutral-600">Add your card to start your plan. Your first payment is today, then once a month. Cancel anytime.</p>)}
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
      {/* Everything about signing in, together: the email, the password, and two-step below. */}
      <section id="sign-in" className="rounded-2xl bg-white/85 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Sign-in</h2>
        <p className="mb-0 mt-1 text-[14px] text-neutral-600">Signs in with <b className="font-medium text-lxink">{store.owner_email || "no email yet"}</b></p>
        {q.em && EM[q.em] && <p className="mb-0 mt-3 rounded-full px-5 py-2.5 text-[14px] text-lxink" style={{ background: EM[q.em][0] }}>{EM[q.em][1]}</p>}
        <form action={changeOwnerEmail} className="mt-4 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <label className="grid gap-1 text-xs font-medium text-neutral-600">New sign-in email<input name="email" type="email" required autoComplete="off" className={field} /></label>
          <label className="grid gap-1 text-xs font-medium text-neutral-600">Type it again<input name="email_again" type="email" required autoComplete="off" className={field} /></label>
          <SaveButton className="h-10 rounded-lg bg-neutral-900 px-5 text-sm text-white">Change email</SaveButton>
        </form>
        <h3 className="mb-0 mt-7 text-[15px] font-semibold">Password</h3>
        {q.pw && PW[q.pw] && <p className="mb-0 mt-3 rounded-full px-5 py-2.5 text-[14px] text-lxink" style={{ background: PW[q.pw][0] }}>{PW[q.pw][1]}</p>}
        <form action={setOwnerPassword} className="mt-4 grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <label className="grid gap-1 text-xs font-medium text-neutral-600">{hasPw ? "New password" : "Choose a password"}<input name="password" type="password" minLength={8} required autoComplete="new-password" className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" /></label>
          <label className="grid gap-1 text-xs font-medium text-neutral-600">Type it again<input name="again" type="password" minLength={8} required autoComplete="new-password" className="rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" /></label>
          <SaveButton className="h-10 rounded-lg bg-neutral-900 px-5 text-sm text-white">{hasPw ? "Change password" : "Save password"}</SaveButton>
        </form>
        <p className="mb-0 mt-3 text-[12px] text-neutral-500">{hasPw ? "You can sign in with your email and password, Google, or an emailed link." : "Set one so you can sign in with your email and password. Google and the emailed link still work too."} At least 8 characters.</p>
      </section>
      <section id="two-step" className="rounded-2xl bg-white/85 p-6 shadow-sm">
        <h2 className="text-lg font-semibold">Two-step sign-in</h2>
        {q.tfa && TFA[q.tfa] && <p className="mb-0 mt-3 rounded-full px-5 py-2.5 text-[14px] text-lxink" style={{ background: TFA[q.tfa][0] }}>{TFA[q.tfa][1]}</p>}
        {tfa.secret ? (
          <form action={turnOffTwoStep} className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-end">
            <p className="m-0 text-[14px] text-neutral-700"><span className="mr-2 inline-block rounded-full bg-[#DDF5B5] px-3 py-1 text-xs">On</span>After you sign in, we ask for a 6-digit code from your authenticator app. To turn it off, type a code from the app.</p>
            <span className="flex gap-3"><input name="code" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" required className="w-36 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" /><SaveButton className="h-10 rounded-lg border border-neutral-900 px-5 text-sm">Turn off</SaveButton></span>
          </form>
        ) : qr ? (
          <div className="mt-4 grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
            <img src={qr} alt="Scan this with your authenticator app" width={180} height={180} className="rounded-lg" />
            <form action={confirmTwoStep} className="grid gap-3">
              <p className="m-0 text-[14px] text-neutral-700">1. Open Google Authenticator on your phone and tap + to scan this code.<br />2. Type the 6-digit code it shows for Marvberry Shop.</p>
              <p className="m-0 text-[12px] text-neutral-500">Can&rsquo;t scan? Enter this key in the app instead: <code className="select-all">{tfa.pending}</code></p>
              <span className="flex gap-3"><input name="code" inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" required className="w-36 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm" /><SaveButton className="h-10 rounded-lg bg-neutral-900 px-5 text-sm text-white">Turn on</SaveButton></span>
            </form>
          </div>
        ) : (
          <form action={startTwoStep} className="mt-4 grid gap-4 md:grid-cols-[1fr_auto] md:items-center">
            <p className="m-0 text-[14px] text-neutral-700">Keep your store safe even if someone learns your password. After you sign in, we&rsquo;ll ask for a code from Google Authenticator or any authenticator app on your phone.</p>
            <SaveButton className="h-10 rounded-lg bg-neutral-900 px-5 text-sm text-white">Set it up</SaveButton>
          </form>
        )}
      </section>
      <StoreEditor id={store.id} owner part="settings" />
    </Frame>
  )
}
