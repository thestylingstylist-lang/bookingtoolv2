// Marvberry's terms: plans, payment and the 30-day money-back guarantee. Draft for attorney review.
import type { Metadata } from "next"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cutive-mono/400.css"
import { MVR_CSS } from "../resources/styles"

export const metadata: Metadata = {
  alternates: { canonical: "/terms" },
  title: { absolute: "Terms — Marvberry" },
  description: "Marvberry's plans, payment and 30-day money-back guarantee.",
}

const EFFECTIVE = "December 9, 2026"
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
          <p>These terms are between you, the real estate agent or team buying Marvberry, and Marvberry (&ldquo;we,&rdquo; &ldquo;us&rdquo;). By completing a purchase, you agree to them.</p>
        </section>

        <section>
          <h2>2. What you can buy</h2>
          <p><strong>The Marvberry Suite, monthly.</strong> $150 a month. You&rsquo;re charged when you check out and on the same date each month after that, until you cancel.</p>
          <p><strong>The Marvberry Suite, prepaid year.</strong> $1,650 for 12 months: 12 months for the price of 11. After the 12 months, the Suite continues at $150 a month, and we send you an invoice for each month. You can cancel before then.</p>
          <p><strong>The Atelier.</strong> A private commission, from $2,500. The full scope, timing and price of your commission are set out in your Atelier agreement.</p>
        </section>

        <section>
          <h2>3. Paying</h2>
          <p>Payments are handled by our payment provider. Card numbers never reach Marvberry.</p>
          <p>For the prepaid year and the Atelier, you can pay in full or split your payment with a payment plan offered at checkout. A payment plan is an agreement between you and the payment plan provider. We receive the full amount when you check out, and your payment plan doesn&rsquo;t change these terms.</p>
          <p>There are no free trials.</p>
        </section>

        <section>
          <h2>4. Our 30-day money-back guarantee</h2>
          <p>If you&rsquo;ve given Marvberry a real try and it isn&rsquo;t right for you, we&rsquo;ll refund you in full. To qualify, within 30 days of your purchase you must have:</p>
          <ol>
            <li>completed your account setup, including your call with your Client Advisor; and</li>
            <li>either added at least three clients, or had Diana prepare at least one agreement or offer that you then sent.</li>
          </ol>
          <p>To ask for a refund, message us from Support in your account or email <a href={`mailto:${MAIL}`}>{MAIL}</a> within the 30 days. Refunds go back to the way you paid. If you paid with a payment plan, the refund goes through the payment plan provider.</p>
          <p>For the Atelier, the guarantee applies before work on your commission starts. The details are in your Atelier agreement.</p>
        </section>

        <section>
          <h2>5. Cancelling</h2>
          <p>You can cancel your monthly Suite at any time from Billing in your account. You keep access until the end of the month you&rsquo;ve paid for. Outside the money-back guarantee, payments already made aren&rsquo;t refunded.</p>
        </section>

        <section>
          <h2>6. Your account and your clients&rsquo; information</h2>
          <p>Your business is yours. Everything in your suite is encrypted, and each agent&rsquo;s account is sealed off from every other. How we handle information is set out in our <a href="/privacy">Privacy Policy</a>.</p>
          <p>Keep your password private, and use Marvberry lawfully and in line with your brokerage&rsquo;s rules.</p>
        </section>

        <section>
          <h2>7. Changes to these terms</h2>
          <p>If we change these terms, we&rsquo;ll tell you by email before the change applies to you.</p>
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
