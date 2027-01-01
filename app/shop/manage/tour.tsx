"use client"
// The back office tour, like the agents' one: the page dims, one part of the menu lights up at a time,
// and a small card says what it's for. Next, Back, or Skip. Plays once; "Show me around" replays it.
import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

const SEEN = "mb-shop-toured"
type Stop = { sel: string; title: string; line: string }
const STOPS: Stop[] = [
  { sel: 'aside a[href="/shop/manage"]', title: "Today", line: "Every morning, this is where you see what needs you and how the business is doing." },
  { sel: 'aside a[href="/shop/manage/products"], aside a[href^="/shop/manage/orders"]', title: "Shop", line: "Your products and orders. When someone buys, it shows up here and the receipt goes out by itself." },
  { sel: 'aside a[href="/shop/manage/booking"]', title: "Booking", line: "Your services, schedule and clients, with every visit and note in one place." },
  { sel: 'aside a[href="/shop/manage/community"]', title: "Community", line: "Where your members gather, and where you post for them." },
  { sel: 'aside a[href="/shop/manage/page"]', title: "Design", line: "Your website. Change words and photos right on the page." },
  { sel: 'aside a[href="/shop/manage/settings"]', title: "Settings", line: "Your payments, your plan and your sign-in." },
  { sel: 'aside button[aria-label="Send feedback"]', title: "Send feedback", line: "Wish Marvberry did something it doesn't yet? Tell us here. We read every note." },
  { sel: "aside [data-help]", title: "Need help?", line: "A real person on the Marvberry team, right here whenever you need us." },
]

const visible = (el: Element | null): el is HTMLElement => {
  if (!el) return false
  const r = (el as HTMLElement).getBoundingClientRect()
  return r.width > 0 && r.height > 0
}
const find = (sel: string) => [...document.querySelectorAll(sel)].find(visible) ?? null

export default function ShopTour({ auto }: { auto: boolean }) {
  const [on, setOn] = useState(false)
  const [i, setI] = useState(0)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const [stops, setStops] = useState<Stop[]>([])
  const raf = useRef(0)

  const begin = useCallback(() => {
    const here = STOPS.filter((s) => find(s.sel))
    if (!here.length) return
    setStops(here); setI(0); setOn(true)
  }, [])

  useEffect(() => {
    let seen = false
    try { seen = localStorage.getItem(SEEN) === "1" } catch {}
    const replay = () => begin()
    addEventListener("mb-tour", replay)
    const asked = new URLSearchParams(location.search).get("tour") === "1"
    const t = asked || (auto && !seen) ? setTimeout(begin, 700) : undefined
    return () => { removeEventListener("mb-tour", replay); if (t) clearTimeout(t) }
  }, [auto, begin])

  const measure = useCallback(() => { if (on && stops[i]) setRect(find(stops[i].sel)?.getBoundingClientRect() ?? null) }, [on, i, stops])
  useEffect(() => {
    if (!on) return
    measure()
    const again = () => { cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(measure) }
    addEventListener("resize", again); addEventListener("scroll", again, true)
    return () => { removeEventListener("resize", again); removeEventListener("scroll", again, true) }
  }, [on, measure])

  const finish = () => { try { localStorage.setItem(SEEN, "1") } catch {}; setOn(false) }
  if (!on || !stops[i]) return null

  const stop = stops[i]
  const last = i === stops.length - 1
  const pad = 6
  const spot = rect ? { top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 } : null
  let card: React.CSSProperties = { left: "50%", top: "50%", transform: "translate(-50%,-50%)" }
  if (spot) {
    const w = 340
    if (spot.left + spot.width + 20 + w < innerWidth) card = { left: spot.left + spot.width + 20, top: Math.max(16, Math.min(spot.top - 8, innerHeight - 230)) }
    else card = { left: Math.max(16, Math.min(spot.left, innerWidth - w - 16)), top: Math.min(innerHeight - 230, spot.top + spot.height + 16) }
  }

  return createPortal(
    <div className="st" role="dialog" aria-label="A quick tour of your back office">
      {spot ? <div className="st-spot" style={spot} /> : <div className="st-dim" />}
      <div className="st-card" style={card} key={i}>
        <p className="st-count">{i + 1} of {stops.length}</p>
        <p className="st-title">{stop.title}</p>
        <p className="st-line">{stop.line}</p>
        <div className="st-row">
          <button type="button" className="st-skip" onClick={finish}>{last ? "" : "Skip tour"}</button>
          <div className="st-btns">
            {i > 0 && <button type="button" className="st-back" onClick={() => setI(i - 1)}>Back</button>}
            <button type="button" className="st-next" onClick={() => (last ? finish() : setI(i + 1))}>{last ? "Got it" : "Next"}</button>
          </div>
        </div>
      </div>
      <style>{`
.st{position:fixed;inset:0;z-index:100;font-family:Jost,system-ui,sans-serif}
.st-dim{position:fixed;inset:0;background:rgba(26,26,26,.45)}
.st-spot{position:fixed;border-radius:14px;box-shadow:0 0 0 9999px rgba(26,26,26,.45),0 0 0 2px #fff;transition:top .45s cubic-bezier(.3,.9,.3,1),left .45s cubic-bezier(.3,.9,.3,1),width .45s,height .45s;pointer-events:none}
.st-card{position:fixed;width:min(340px,calc(100vw - 32px));background:#fff;border-radius:20px;padding:20px 22px 16px;box-shadow:0 30px 70px -20px rgba(26,26,26,.5);animation:stIn .45s cubic-bezier(.2,1.2,.4,1) both}
@keyframes stIn{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:none}}
.st-card[style*="translate(-50%"]{animation:none}
.st-count{margin:0;font-size:11.5px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:#6B655C}
.st-title{margin:8px 0 0;font-family:"Cormorant Garamond",Georgia,serif;font-size:26px;line-height:1.1;color:#1A1A1A}
.st-line{margin:6px 0 0;font-size:15px;line-height:1.55;color:#55524C}
.st-row{display:flex;align-items:center;justify-content:space-between;margin-top:18px}
.st-btns{display:flex;gap:8px}
.st button{font:inherit;cursor:pointer;border:0;background:none}
.st .st-skip{font-size:13.5px;color:#8A847A;padding:6px 0}
.st .st-back{font-size:14px;padding:9px 14px;border-radius:999px;color:#1A1A1A}
.st .st-next{font-size:14px;font-weight:500;padding:9px 18px;border-radius:999px;background:#1A1A1A;color:#fff}
@media (prefers-reduced-motion:reduce){.st-spot{transition:none}.st-card{animation:none}}
`}</style>
    </div>,
    document.body,
  )
}
