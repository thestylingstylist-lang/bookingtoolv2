// Marvberry's general terms for everyone who uses Marvberry: store owners on Marvberry Shop and agents on Marvberry.
import type { Metadata } from "next"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cutive-mono/400.css"
import { MVR_CSS } from "../resources/styles"

export const metadata: Metadata = {
  alternates: { canonical: "/terms" },
  title: { absolute: "Terms — Marvberry" },
  description: "The terms for using Marvberry and Marvberry Shop: your plan, paying, cancelling, and your store.",
}

const EFFECTIVE = "December 25, 2026"
const MAIL = "team@marvberry.com"

export default function Terms() {
  return (
    <div className="mvr tm">
      <header className="bar"><a className="bwm" href="/" aria-label="Marvberry" /></header>
      <main>
        <p className="lab">Marvberry</p>
        <h1>Terms</h1>
        <p className="meta">Effective {EFFECTIVE}</p>

        <section>
          <h2>1. Who these terms are between</h2>
          <p>These terms are between you and Marvberry (&ldquo;we,&rdquo; &ldquo;us&rdquo;). They apply when you open a store on Marvberry Shop, join a Marvberry plan, or use any Marvberry service. By signing up or paying, you agree to them.</p>
        </section>

        <section>
          <h2>2. Your plan</h2>
          <p>Your plan and its price are shown when you sign up and in your account. The Marvberry Shop plan is $9.99 a month at its current price. You&rsquo;re charged when you start and on the same date each month after that, until you cancel.</p>
          <p>If we ever change the price of your plan, we&rsquo;ll email you before the new price applies to you.</p>
        </section>

        <section>
          <h2>3. Paying and cancelling</h2>
          <p>Payments are handled by our payment provider. Card numbers never reach Marvberry.</p>
          <p>You can cancel any time from your account. You keep access until the end of the month you&rsquo;ve paid for. Payments already made aren&rsquo;t refunded, unless the law says otherwise.</p>
          <p>Shipping labels you buy in your back office are charged to your card on file at the postage price plus 50&cent; each.</p>
          <p>Referral credits are added to your plan balance when a friend you invited has paid for two months. Credits have no cash value.</p>
        </section>

        <section>
          <h2>4. Your store and your sales</h2>
          <p>Your store, your products, your words and your photos are yours. You give us permission to show them only so we can run your store.</p>
          <p>Money from your sales goes to your own payment account, under your name. Marvberry doesn&rsquo;t hold your money. Your payment account is also covered by the payment provider&rsquo;s own terms.</p>
          <p>You are the seller. You&rsquo;re responsible for what you sell, delivering it, your prices, any taxes, your store&rsquo;s policies (like returns), and answering your customers.</p>
        </section>

        <section>
          <h2>5. Using Marvberry fairly</h2>
          <p>Use Marvberry lawfully and honestly. Don&rsquo;t sell anything illegal, misleading or harmful, don&rsquo;t use someone else&rsquo;s work or name without permission, and don&rsquo;t try to get into anyone else&rsquo;s store or account. Keep your password and sign-in codes private.</p>
          <p>If a store breaks these terms, we may pause or close it. Where we can, we&rsquo;ll tell you first and give you a chance to fix it.</p>
        </section>

        <section>
          <h2>6. Our part</h2>
          <p>We work hard to keep Marvberry running well and your information safe. We keep improving it, so features may change over time. How we handle information is set out in our <a href="/privacy">Privacy Policy</a>.</p>
          <p>Marvberry is provided as it is. As far as the law allows, we aren&rsquo;t responsible for lost sales or other indirect losses, and our total responsibility to you is limited to what you paid us in the 12 months before the problem.</p>
        </section>

        <section>
          <h2>7. Changes to these terms</h2>
          <p>If we change these terms, we&rsquo;ll tell you by email before the change applies to you. These terms are governed by the laws of New Jersey.</p>
        </section>

        <section>
          <h2>8. Contact</h2>
          <p>Questions about these terms: <a href={`mailto:${MAIL}`}>{MAIL}</a>.</p>
        </section>
      </main>
      <style>{MVR_CSS}</style>
      <style>{`
.tm main{max-width:760px}
.tm .meta{margin:12px 0 0;font:400 13px var(--mono);color:var(--soft)}
.tm section{margin-top:40px}
.tm h2{margin:0 0 12px;font:400 26px/1.2 var(--serif)}
.tm p,.tm li{font:400 15px/1.75 var(--mono);color:var(--ink)}
.tm p{margin:0 0 12px}
.tm ol{margin:0 0 12px;padding-left:22px}
.tm strong{font-weight:400;font-family:var(--serif);font-size:19px}
.tm a{color:var(--golddeep)}
`}</style>
    </div>
  )
}
