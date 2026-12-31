"use client"
// Right under the hero: real Marvberry pages, sliding sideways as the visitor scrolls down.
// Each page also scrolls inside its frame, so it reads as a whole site, not just a header.
// A thin green line underneath grows with the scroll.
import { useEffect, useRef } from "react"

const PAGES = ["b-salon", "s-shop", "c-coach", "b-studio", "m-gather", "s-shop", "b-salon", "c-coach"]

export default function Reel() {
  const wrap = useRef<HTMLElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = wrap.current, r = row.current, ln = line.current
    if (!el || !r || !ln) return
    let raf = 0
    const draw = () => {
      raf = 0
      const box = el.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)))
      const travel = Math.max(0, r.scrollWidth - window.innerWidth)
      r.style.transform = `translate3d(${-p * travel}px,0,0)`
      ln.style.transform = `scaleX(${p})`
      // Each page scrolls inside its frame a little behind the row, staggered so they don't move in step.
      r.querySelectorAll<HTMLImageElement>("img").forEach((img, k) => {
        const frame = img.parentElement!
        const room = Math.max(0, img.offsetHeight - frame.offsetHeight)
        const q = Math.min(1, Math.max(0, p * 1.25 - (k % 3) * 0.08))
        img.style.transform = `translate3d(0,${-q * room}px,0)`
      })
    }
    const ask = () => { if (!raf) raf = requestAnimationFrame(draw) }
    draw()
    addEventListener("scroll", ask, { passive: true })
    addEventListener("resize", ask)
    return () => { removeEventListener("scroll", ask); removeEventListener("resize", ask); cancelAnimationFrame(raf) }
  }, [])

  return (
    <section className="h6-reel" ref={wrap} aria-label="Stores made with Marvberry">
      <div className="h6-reel-pin">
        <div className="h6-reel-row" ref={row}>
          {PAGES.map((t, i) => (
            <div className="h6-reel-page" key={i}>
              <img src={`/home/v6/tpl-${t}.webp`} alt={i === 0 ? "A Marvberry store page for Maison Ivy Studio" : ""} width={760} height={1625} loading={i < 3 ? "eager" : "lazy"} />
            </div>
          ))}
        </div>
        <div className="h6-reel-track"><div className="h6-reel-line" ref={line} /></div>
      </div>
    </section>
  )
}
