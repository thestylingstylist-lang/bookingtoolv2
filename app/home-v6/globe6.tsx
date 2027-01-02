"use client"
// Right under the hero: store pages on a turning half globe. As people scroll, it turns and the
// pages come round toward them. Only each page's top shows, so the full designs stay for paying stores.
// A thin line in the accent colour underneath grows with the scroll.
import { useEffect, useRef } from "react"

const N = 12
const PER = 8
const R = 1160

export default function Globe6() {
  const wrap = useRef<HTMLElement>(null)
  const ball = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLDivElement>(null)
  const tiles = useRef<(HTMLDivElement | null)[]>([])
  const spots = Array.from({ length: PER }, (_, i) => ({ lon: (360 / PER) * i, img: ((i * 3) % N) + 1 }))

  useEffect(() => {
    const el = wrap.current, b = ball.current, ln = line.current
    if (!el || !b || !ln) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let on = false, raf = 0
    const t0 = performance.now()
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(tick) })
    io.observe(el)
    function tick(now: number) {
      raf = 0
      if (!on || !el || !b || !ln) return
      const box = el.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)))
      const spin = -p * 220 - (still ? 0 : ((now - t0) / 1000) * 2.5)
      const tilt = -3 - p * 5
      b.style.transform = `translateZ(${-R}px) rotateX(${tilt}deg) rotateY(${spin}deg)`
      ln.style.transform = `scaleX(${p})`
      const T = (tilt * Math.PI) / 180
      spots.forEach((s, i) => {
        const t = tiles.current[i]
        if (!t) return
        const L = ((spin + s.lon) * Math.PI) / 180
        const face = Math.cos(L) * Math.cos(T)
        t.style.opacity = face <= 0.08 ? "0" : Math.min(1, face * 1.25).toFixed(3)
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="h6-globe" ref={wrap} aria-label="Stores made with Marvberry">
      <div className="h6-globe-pin">
        <div className="h6-globe-stage" aria-hidden>
          <div className="h6-globe-ball" ref={ball}>
            {spots.map((s, i) => (
              <div key={i} ref={(n) => { tiles.current[i] = n }} className="h6-globe-tile" style={{ transform: `rotateY(${s.lon}deg) translateZ(${R}px)` }}>
                <img src={`/home/site-${s.img === 1 ? "vita" : s.img}.webp`} alt="" loading="lazy" width={960} height={600} />
              </div>
            ))}
          </div>
        </div>
        <div className="h6-globe-track"><div className="h6-globe-line" ref={line} /></div>
      </div>
    </section>
  )
}
