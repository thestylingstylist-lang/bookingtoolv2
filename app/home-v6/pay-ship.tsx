"use client"
// Payments and shipping: the section holds still while the visitor scrolls through it. Two prints
// sit stacked like photos on a table. The payments print lifts and flips away, the shipping print
// comes forward, and the words change with it. With reduced motion on, the two show one after the other.
import { useEffect, useRef, useState } from "react"

const STEPS = [
  { h: "Let them choose how to pay.", line: "Apple Pay, Google Pay, Klarna or card. Pay in full, or split it.", img: "pay", alt: "A Maison Ivy Studio checkout for lavender body oil, with Apple Pay, Google Pay, Klarna and card" },
  { h: "Let them choose how to receive it.", line: "Live rates from USPS, UPS, DHL and more, at home or overseas.", img: "ship", alt: "Delivery options at checkout, with live rates from USPS, UPS, DHL and FedEx" },
]

export default function PayShip() {
  const wrap = useRef<HTMLElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const under = useRef<HTMLDivElement>(null)
  const [still, setStill] = useState(false)
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setStill(true); return }
    const el = wrap.current, a = top.current, b = under.current
    if (!el || !a || !b) return
    let raf = 0
    const draw = () => {
      raf = 0
      const box = el.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)))
      // Hold on payments, flip between 30% and 70% of the way through, then hold on shipping.
      const q = Math.min(1, Math.max(0, (p - 0.3) / 0.4))
      const e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2
      // The top print lifts off the stack, turns over toward the visitor and leaves to the upper left.
      a.style.transform = `perspective(1600px) translate3d(${-e * 34}%, ${-e * 46}%, ${e * 120}px) rotate(${-2.5 - e * 14}deg) rotateY(${-e * 70}deg)`
      a.style.opacity = String(e < 0.4 ? 1 : Math.max(0, 1 - (e - 0.4) / 0.35))
      b.style.transform = `translate3d(${(1 - e) * 3}%, ${(1 - e) * 4}%, 0) rotate(${3 - e * 4}deg) scale(${0.95 + e * 0.05})`
      setStep(e > 0.5 ? 1 : 0)
    }
    const ask = () => { if (!raf) raf = requestAnimationFrame(draw) }
    draw()
    addEventListener("scroll", ask, { passive: true })
    addEventListener("resize", ask)
    return () => { removeEventListener("scroll", ask); removeEventListener("resize", ask); cancelAnimationFrame(raf) }
  }, [])

  if (still) {
    return (
      <section className="h6-ps still" id="payments">
        {STEPS.map((s) => (
          <div className="h6-ps-row" key={s.img}>
            <div className="h6-ps-copy"><h2>{s.h}</h2><p>{s.line}</p></div>
            <div className="h6-ps-stack"><div className="h6-print"><img src={`/home/v6/${s.img}.webp`} alt={s.alt} width={1536} height={1024} /></div></div>
          </div>
        ))}
      </section>
    )
  }

  return (
    <section className="h6-ps" id="payments" ref={wrap}>
      <div className="h6-ps-pin">
        <div className="h6-ps-row">
          <div className="h6-ps-copy" aria-live="polite">
            {STEPS.map((s, i) => (
              <div key={s.img} className={"h6-ps-words" + (i === step ? " on" : "")} aria-hidden={i !== step}>
                <h2>{s.h}</h2><p>{s.line}</p>
              </div>
            ))}
          </div>
          <div className="h6-ps-stack">
            <div className="h6-print under" ref={under}><img src="/home/v6/ship.webp" alt={STEPS[1].alt} width={1536} height={1024} /></div>
            <div className="h6-print top" ref={top}><img src="/home/v6/pay.webp" alt={STEPS[0].alt} width={1536} height={1024} /></div>
          </div>
        </div>
      </div>
    </section>
  )
}
