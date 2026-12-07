import type { Metadata } from "next"
import { MVR_CSS } from "../styles"
import SignupForm from "../signup-form"

export const metadata: Metadata = {
  alternates: { canonical: "/resources/cash-offer-guide" },
  title: "6 Steps to a Smarter Cash Offer · Marvberry",
  description: "A first-time buyer's guide to using cash with confidence. Fillable, with your name and brokerage on the cover.",
}

// The landing page for the LinkedIn post: one guide, one signup.
export default function CashOfferGuide() {
  return (
    <div className="mvr">
      <div className="top">
        <header className="bar">
          <a className="bwm" href="/" aria-label="Marvberry" />
        </header>
        <nav className="menu" aria-label="Main">
          <a href="/chat">Private fitting</a>
        </nav>
      </div>
      <main>
        <p className="lab">Marvberry / Resource 001</p>
        <h1>6 Steps to a Smarter Cash Offer</h1>
        <p className="sub">A first-time buyer&rsquo;s guide to using cash with confidence. Fillable, with your name and brokerage on the cover.</p>
        <div className="gl" />
        <p className="body">Your cash buyer loves the house. They think cash means a discount. This guide walks them through it before the offer, so they make one they&rsquo;ll stand behind, win or lose.</p>
        <SignupForm resource="cash-offer-guide" />
      </main>
      <footer>
        <a href="/privacy">Privacy policy</a>
      </footer>
      <style>{MVR_CSS}</style>
    </div>
  )
}
