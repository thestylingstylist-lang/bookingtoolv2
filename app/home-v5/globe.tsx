"use client"
// The store pages sit on a sphere. As people scroll, it turns, and the pages come round toward them with depth.
import { useEffect, useRef } from "react"

const N = 12
const ROWS = [-26, 0, 26]
const PER = 9
const R = 640

export default function Globe() {
  const wrap = useRef<HTMLDivElement>(null)
  const ball = useRef<HTMLDivElement>(null)
  const tiles = useRef<(HTMLDivElement | null)[]>([])

  const spots = ROWS.flatMap((lat, r) => Array.from({ length: PER }, (_, i) => ({ lat, lon: (360 / PER) * i + (r % 2 ? 360 / PER / 2 : 0), img: ((r * PER + i * 5) % N) + 1 })))

  useEffect(() => {
    const el = wrap.current, b = ball.current
    if (!el || !b) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let on = false, raf = 0
    const t0 = performance.now()
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(tick) })
    io.observe(el)
    function tick(now: number) {
      raf = 0
      if (!on || !el || !b) return
      const box = el.getBoundingClientRect()
      const p = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)))
      const spin = -p * 220 - (still ? 0 : ((now - t0) / 1000) * 2.5)
      const tilt = -2 - p * 12
      b.style.transform = `translateZ(${-R}px) rotateX(${tilt}deg) rotateY(${spin}deg)`
      const T = (tilt * Math.PI) / 180
      spots.forEach((s, i) => {
        const t = tiles.current[i]
        if (!t) return
        const la = (s.lat * Math.PI) / 180, L = ((spin + s.lon) * Math.PI) / 180
        // How much this page faces the viewer: 1 straight on, 0 side-on, below 0 behind.
        const face = Math.sin(la) * Math.sin(T) + Math.cos(la) * Math.cos(L) * Math.cos(T)
        t.style.opacity = face <= 0.08 ? "0" : Math.min(1, face * 1.25).toFixed(3)
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => { io.disconnect(); cancelAnimationFrame(raf) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="h5-globe" ref={wrap} id="templates">
      <style>{GLOBE_CSS}</style>
      <div className="h5-globe-pin">
        <div className="h5-globe-copy">
          <p className="h5-kick">Made with Marvberry</p>
          <h2>Pages that look <em>designed.</em></h2>
          <p className="h5-lead">Pick a look made for your kind of business, add your photos, and it&rsquo;s yours.</p>
        </div>
        <div className="h5-globe-stage" aria-hidden>
          <div className="h5-globe-ball" ref={ball}>
            {spots.map((s, i) => (
              <div key={i} ref={(n) => { tiles.current[i] = n }} className="h5-globe-tile" style={{ transform: `rotateY(${s.lon}deg) rotateX(${-s.lat}deg) translateZ(${R}px)` }}>
                <img src={`/home/site-${s.img}.webp`} alt="" loading="lazy" width={960} height={600} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

const GLOBE_CSS = `
.h5-globe{position:relative;height:320vh;background:var(--bg)}
.h5-globe-pin{position:sticky;top:0;height:100vh;overflow:hidden;display:flex;flex-direction:column;align-items:center}
.h5-globe-copy{position:relative;z-index:2;text-align:center;padding:clamp(72px,10vh,120px) 20px 0;max-width:760px}
.h5-globe-copy h2{margin:0 auto}.h5-globe-copy .h5-lead{max-width:600px;margin-left:auto;margin-right:auto}
.h5-globe-stage{position:absolute;inset:0;top:30vh;z-index:0;perspective:1500px;perspective-origin:50% 40%;display:flex;align-items:center;justify-content:center}
.h5-globe-ball{position:relative;width:0;height:0;scale:.78;transform-style:preserve-3d;will-change:transform}
.h5-globe-tile{position:absolute;left:-210px;top:-131px;width:420px;height:262px;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:10px;overflow:hidden;box-shadow:0 18px 40px -18px rgba(28,27,26,.35);background:#EEEAE4}
.h5 .h5-globe-tile img{display:block;width:100%;height:100%;object-fit:cover}
.h5-globe::after{content:"";position:absolute;left:0;right:0;bottom:0;height:18vh;background:linear-gradient(rgba(251,250,248,0),var(--bg));pointer-events:none}
@media (max-width:1000px){.h5-globe-ball{scale:.66}}
@media (max-width:640px){.h5-globe{height:260vh}.h5-globe-ball{scale:.46}.h5-globe-stage{top:24vh}}
`
