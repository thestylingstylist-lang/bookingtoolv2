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

        <section className="short">
          <h2>The short version</h2>
          <ul>
            <li>You&rsquo;re responsible for your account, your store, what you sell and how you use Marvberry.</li>
            <li>Your store and your sales money are yours.</li>
            <li>You can ask for a full refund within 30 days of your first payment. Cancel any time after that.</li>
            <li>Apps and services from other companies are theirs. We aren&rsquo;t responsible for them, even when they show inside Marvberry.</li>
            <li>Use Marvberry honestly and lawfully, or your store may be paused.</li>
          </ul>
          <p>The full terms are below. They&rsquo;re what count.</p>
        </section>

        <section>
          <h2>1. Who these terms are between</h2>
          <p>These terms are between you and Marvberry (&ldquo;we,&rdquo; &ldquo;us&rdquo;). They apply when you open a store on Marvberry Shop, join a Marvberry plan, or use any Marvberry service. By signing up or paying, you agree to them.</p>
        </section>

        <section>
          <h2>2. Your account</h2>
          <p>You must be at least 18, or the age of adulthood where you live, and use Marvberry for your business, ministry or work.</p>
          <p>Give us true details and keep them up to date. The email on your account is how we reach you, so keep an eye on it.</p>
          <p>You&rsquo;re responsible for everything done in your account, including by anyone you let in. Keep your password and sign-in codes private, and tell us right away if you think someone else got in.</p>
        </section>

        <section>
          <h2>3. Your plan, paying and refunds</h2>
          <p>Your plan and its price are shown when you sign up and in your account. You&rsquo;re charged when you start and on the same date each period after that, until you cancel.</p>
          <p>Payments are handled by our payment provider. Card numbers never reach Marvberry.</p>
          <p><strong>Refunds.</strong> You can ask for a full refund within 30 days of your first payment. Message us from your account or email <a href={`mailto:${MAIL}`}>{MAIL}</a>. After those 30 days, payments already made aren&rsquo;t refunded, unless the law says otherwise.</p>
          <p>You can cancel any time from your account. You keep access until the end of the period you&rsquo;ve paid for.</p>
          <p>Extras you buy in your back office, like shipping labels, are charged to your card on file at the price shown before you buy. Referral credits are added as shown in your account and have no cash value.</p>
          <p>If a price changes, we&rsquo;ll email you before the new price applies to you.</p>
        </section>

        <section>
          <h2>4. Your store and your sales</h2>
          <p>Your store, your products, your words and your photos are yours. You give us permission to show them only so we can run your store.</p>
          <p>Money from your sales goes to your own payment account, under your name. Marvberry doesn&rsquo;t hold your money. Your payment account is also covered by the payment provider&rsquo;s own terms.</p>
          <p>You are the seller. You&rsquo;re responsible for what you sell, delivering it, your prices, any taxes, your store&rsquo;s policies (like returns), answering your customers, and following the laws that apply to your business.</p>
        </section>

        <section>
          <h2>5. Other companies&rsquo; apps and services</h2>
          <p>Marvberry works with services from other companies, like payments, shipping, email, sign-in and video calls, and you may add others yourself. Those services belong to those companies, under their own terms.</p>
          <p>We aren&rsquo;t responsible for them, how they work, or what they do with your information, even when they appear inside Marvberry or on your store. If one stops working or changes, we&rsquo;ll do our best to help, but we can&rsquo;t promise a fix.</p>
        </section>

        <section>
          <h2>6. Using Marvberry fairly</h2>
          <p>Use Marvberry lawfully and honestly. Don&rsquo;t sell anything illegal, misleading or harmful. Don&rsquo;t use someone else&rsquo;s work, brand or name without permission. Don&rsquo;t try to get into anyone else&rsquo;s store or account, copy Marvberry, or get around how it works, including with bots or scrapers.</p>
          <p>If a store breaks these terms, we may pause or close it. Where we can, we&rsquo;ll tell you first and give you a chance to fix it.</p>
        </section>

        <section>
          <h2>7. Responsibility and liability</h2>
          <p>We work hard to keep Marvberry running well and your information safe, and we keep improving it, so features may change. How we handle information is set out in our <a href="/privacy">Privacy Policy</a>.</p>
          <p>Marvberry is provided as it is and as available. We can&rsquo;t promise it will never have an outage or a mistake.</p>
          <p>As far as the law allows, we aren&rsquo;t responsible for lost sales, lost profits, lost data or other indirect losses. Our total responsibility to you is limited to what you paid us in the 12 months before the problem.</p>
          <p>If someone makes a claim against Marvberry because of your store, your products, your content or how you used Marvberry, you agree to cover the cost of that claim.</p>
        </section>

        <section>
          <h2>8. Ending</h2>
          <p>You can close your account any time. We may close an account that breaks these terms, or that hasn&rsquo;t paid. Parts of these terms that by their nature should last, like responsibility and liability, still apply after an account closes.</p>
        </section>

        <section>
          <h2>9. Changes to these terms</h2>
          <p>If we change these terms, we&rsquo;ll tell you by email before the change applies to you. These terms are governed by the laws of New Jersey.</p>
        </section>

        <section>
          <h2>10. Contact</h2>
          <p>Questions about these terms: <a href={`mailto:${MAIL}`}>{MAIL}</a>.</p>
        </section>
      </main>
      <style>{MVR_CSS}</style>
      <style>{`
.tm main{max-width:760px}
.tm .meta{margin:12px 0 0;font:400 13px var(--mono);color:var(--soft)}
.tm section{margin-top:40px}
.tm .short{border:1px solid var(--line,#E3DFD9);padding:24px 28px}
.tm ul{margin:0 0 12px;padding-left:20px}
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
