"use client"

// Marvberry home page, v3: the charcoal New York hero, then sheets that rise and stop under the menu.
// "Protect your signature" builds the agent's real Marvberry Card and claims it in one step.
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/cutive-mono/400.css"
import "@fontsource/ibm-plex-mono/300.css"
import "@fontsource/ibm-plex-mono/400.css"
import { useActionState, useEffect, useRef, useState } from "react"
import { HV3_CSS } from "./styles"
import { claimSignature, type SignatureClaim } from "./claim-actions"

// Her accent: the first is Marvberry gold, the default.
const COLOURS = ["#c2a46b", "#141414", "#1f2a3a", "#2f3b30", "#5a2a2e", "#8a7a6a"]

const firstOf = (n: string) => n.trim().split(/\s+/)[0] || ""
// Light or dark lettering on her colour.
const darkOn = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
  return l > 0.6
}

// Trim the empty margin around a logo so it sits like a mark, not a picture.
async function trim(url: string): Promise<string> {
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image()
      i.onload = () => res(i)
      i.onerror = rej
      i.src = url
    })
    const max = 1200
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.round(img.naturalWidth * k), h = Math.round(img.naturalHeight * k)
    const c = document.createElement("canvas")
    c.width = w
    c.height = h
    const x = c.getContext("2d")!
    x.drawImage(img, 0, 0, w, h)
    const d = x.getImageData(0, 0, w, h).data
    const bg = [d[0], d[1], d[2], d[3]]
    const same = (q: number) => (d[q + 3] < 12 && bg[3] < 12) || [0, 1, 2, 3].every((j) => Math.abs(d[q + j] - bg[j]) < 12)
    let t = h, l = w, r = -1, b = -1
    for (let y = 0; y < h; y++)
      for (let xx = 0; xx < w; xx++)
        if (!same((y * w + xx) * 4)) {
          if (y < t) t = y
          if (y > b) b = y
          if (xx < l) l = xx
          if (xx > r) r = xx
        }
    if (r < 0) return c.toDataURL("image/png")
    const o = document.createElement("canvas")
    o.width = r - l + 1
    o.height = b - t + 1
    o.getContext("2d")!.drawImage(c, l, t, o.width, o.height, 0, 0, o.width, o.height)
    return o.toDataURL("image/png")
  } catch {
    return url
  }
}

export default function HomeV3({ luxury, luxuryVideo = false, luxuryPoster = false }: { luxury: boolean; luxuryVideo?: boolean; luxuryPoster?: boolean }) {
  // The guided card builder: 0 is the finished example; 1–4 are the steps, one at a time.
  const [step, setStep] = useState(0)
  const [name, setName] = useState("")
  const [brokerage, setBrokerage] = useState("")
  const [kind, setKind] = useState<"logo" | "headshot">("logo")
  const [logo, setLogo] = useState("")
  const [logoName, setLogoName] = useState("")
  const [color, setColor] = useState(COLOURS[0])
  const [state, claim, pending] = useActionState<SignatureClaim | null, FormData>(claimSignature, null)
  const nameRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const luxRef = useRef<HTMLVideoElement>(null)
  const example = step === 0
  const nm = example ? "Camille Laurent" : name.trim()
  const firm = example ? "Laurent & Co." : brokerage.trim()
  const f = firstOf(nm)
  const ac = example ? COLOURS[0] : color
  const mark = example ? "" : logo

  useEffect(() => {
    const $ = (id: string) => document.getElementById(id) as HTMLElement
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const root = document.querySelector(".hv3") as HTMLElement
    const px = (v: string) => parseFloat(getComputedStyle(root).getPropertyValue(v))
    const timers: number[] = []

    // the hero stays; the video rises over it; the slim bar sticks once it is covered
    const hin = $("hin"), cue = $("hcue"), menu = $("menu"), bar = $("bar")
    function fold() {
      const H = innerHeight, y = Math.min(scrollY, H)
      if (!still) {
        hin.style.transform = `translateY(${-y * 0.12}px)`
        hin.style.opacity = String(1 - (y / H) * 0.7)
      }
      cue.style.opacity = String(Math.max(0, 1 - scrollY / 120))
      const on = scrollY >= H - px("--bar") - 1
      bar.classList.toggle("show", on)
      menu.classList.toggle("show", on)
    }

    // desktop: the sketch tilts slightly toward the cursor, the labels drift a bit more.
    // Off on touch screens and for people who turn on "reduce motion".
    const heroEl = $("mv-hero"), far = $("mv-far"), near = $("mv-near")
    let mx = 0, my = 0, raf = 0
    const apply = () => {
      raf = 0
      far.style.transform = `perspective(1400px) rotateY(${mx * 3}deg) rotateX(${-my * 3}deg) translate(${mx * -10}px,${my * -8}px)`
      near.style.transform = `translate(${mx * -20}px,${my * -14}px)`
    }
    const onMove = (e: MouseEvent) => {
      const r = heroEl.getBoundingClientRect()
      mx = (e.clientX - r.left) / r.width - 0.5
      my = (e.clientY - r.top) / r.height - 0.5
      if (!raf) raf = requestAnimationFrame(apply)
    }
    const onLeave = () => {
      mx = 0
      my = 0
      if (!raf) raf = requestAnimationFrame(apply)
    }
    const tilt = !still && matchMedia("(hover: hover) and (pointer: fine)").matches
    if (tilt) {
      heroEl.addEventListener("mousemove", onMove)
      heroEl.addEventListener("mouseleave", onLeave)
    }

    // each sheet sticks under the menu; a tall sheet scrolls to its end first
    const sheets = [...document.querySelectorAll<HTMLElement>(".hv3 .sheet")]
    function stick() {
      const head = px("--bar") + px("--menu")
      sheets.forEach((s, i) => {
        s.style.zIndex = String(10 + i)
        // phones: the sheets scroll normally, nothing sticks
        s.style.top = i > 0 && innerWidth > 860 ? Math.min(head, innerHeight - s.offsetHeight) + "px" : ""
      })
    }

    // headlines arrive in motion
    const io = new IntersectionObserver(
      (es) => es.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("in")
          io.unobserve(e.target)
        }
      }),
      { rootMargin: "0px 0px -12% 0px" },
    )
    document.querySelectorAll(".hv3 .mv,.hv3 .soft").forEach((el) => io.observe(el))

    // the preview keeps its proportions at any width
    function fitPreview() {
      const w = $("pvw").clientWidth, z = Math.min(1.15, w / 640)
      $("pv").style.transform = `scale(${z})`
      $("pvw").style.height = 640 * z + "px"
    }

    // The video plays on its own, on a loop. Phones only allow that when it's muted, so set it in
    // code (React leaves the muted attribute out of the first HTML) and start it once it's on screen.
    const vios: IntersectionObserver[] = []
    for (const vid of [videoRef.current, luxRef.current]) {
      if (!vid) continue
      vid.muted = true
      vid.defaultMuted = true
      vid.controls = false
      vid.setAttribute("muted", "")
      vid.setAttribute("playsinline", "")
      const play = () => vid.play().catch(() => {})
      play()
      const vio = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? play() : vid.pause())), { threshold: 0.15 })
      vio.observe(vid)
      vios.push(vio)
    }

    // Phone: the luxury shot starts close and keeps easing in as she scrolls through it.
    const cine = document.querySelector("#s6 .cine") as HTMLElement | null
    function zoom() {
      if (!cine) return
      if (innerWidth > 860 || matchMedia("(prefers-reduced-motion: reduce)").matches) return cine.style.removeProperty("--lz")
      const r = cine.getBoundingClientRect()
      const t = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)))
      cine.style.setProperty("--lz", (1.18 + 0.22 * t).toFixed(3))
    }
    addEventListener("scroll", zoom, { passive: true })

    function layout() {
      zoom()
      fitPreview()
      stick()
      fold()
    }
    // a sheet that grows (an error line, a new logo) keeps sticking at the right place
    const ro = new ResizeObserver(() => stick())
    sheets.forEach((s) => ro.observe(s))
    addEventListener("scroll", fold, { passive: true })
    addEventListener("resize", layout)
    document.fonts?.ready.then(layout)
    layout()
    return () => {
      timers.forEach(clearTimeout)
      removeEventListener("scroll", fold)
      removeEventListener("scroll", zoom)
      removeEventListener("resize", layout)
      heroEl.removeEventListener("mousemove", onMove)
      heroEl.removeEventListener("mouseleave", onLeave)
      io.disconnect()
      ro.disconnect()
      vios.forEach((v) => v.disconnect())
    }
  }, [])

  // "Discover Marvberry": glide to the first section, landing just under the menu.
  function discover(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault()
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const root = document.querySelector(".hv3") as HTMLElement
    const px = (v: string) => parseFloat(getComputedStyle(root).getPropertyValue(v))
    const s4 = document.getElementById("s4")!, stack = document.getElementById("stack")!
    scrollTo({ top: stack.offsetTop + s4.offsetTop - (px("--bar") + px("--menu")), behavior: still ? "auto" : "smooth" })
  }

  async function pickLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file || !/^image\//.test(file.type)) return
    const raw = await new Promise<string>((res) => {
      const fr = new FileReader()
      fr.onload = () => res(String(fr.result))
      fr.readAsDataURL(file)
    })
    setLogo(file.type === "image/svg+xml" || kind === "headshot" ? raw : await trim(raw))
    setLogoName(file.name)
  }

  function submit(fd: FormData) {
    fd.set("name", nm)
    fd.set("brokerage", firm)
    fd.set("photoKind", kind)
    fd.set("color", color)
    // The trimmed logo, as she sees it in the preview.
    if (logo) {
      const [head, body] = logo.split(",")
      const type = /data:([^;]+)/.exec(head)?.[1] || "image/png"
      const bin = atob(body)
      const bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
      fd.set("logo", new File([bytes], type === "image/svg+xml" ? "logo.svg" : "logo.png", { type }))
    }
    claim(fd)
  }

  const onAccent = darkOn(ac) ? "#2A2522" : "#FAFAFA"

  return (
    <div className="hv3">
      <header className="top" id="top">
        {/* The approved "frosted sketch" hero. Colours, fonts, copy and spacing as designed. */}
        <section className="mv-hero" id="mv-hero">
          <svg className="mv-layer mv-grain" aria-hidden="true">
            <filter id="mvGrain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
            <rect width="100%" height="100%" filter="url(#mvGrain)" />
          </svg>
          <svg className="mv-layer mv-sketch" id="mv-far" aria-hidden="true" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
            <line className="s k c1" pathLength={1} x1="720" y1="-10" x2="720" y2="910" />
            <line className="s f c1" pathLength={1} x1="30" y1="262" x2="1410" y2="262" />
            <line className="s f c1" pathLength={1} x1="100" y1="254" x2="100" y2="270" />
            <line className="s f c1" pathLength={1} x1="1340" y1="254" x2="1340" y2="270" />
            <line className="s f c2" pathLength={1} x1="250" y1="256" x2="250" y2="268" />
            <line className="s f c2" pathLength={1} x1="560" y1="256" x2="560" y2="268" />
            <line className="s f c2" pathLength={1} x1="880" y1="256" x2="880" y2="268" />
            <line className="s f c2" pathLength={1} x1="1180" y1="256" x2="1180" y2="268" />
            <circle className="dt g c2" cx="560" cy="262" r="3" />
            <line className="s f c2" pathLength={1} x1="250" y1="212" x2="330" y2="212" />
            <circle className="dt f c2" cx="330" cy="212" r="2.5" />
            <path className="s f dash c2" pathLength={1} d="M1150 372 h176 v132 h-176 Z" />
            <line className="s f c3" pathLength={1} x1="1150" y1="394" x2="1326" y2="394" />
            <line className="s f thin c3" pathLength={1} x1="1166" y1="412" x2="1300" y2="412" />
            <line className="s f thin c3" pathLength={1} x1="1166" y1="426" x2="1270" y2="426" />
            <line className="s f c3" pathLength={1} x1="1340" y1="384" x2="1400" y2="384" />
            <circle className="dt f c3" cx="1400" cy="384" r="2.5" />
            <path className="s f c3" pathLength={1} d="M320 640 h150 v160 h-150 Z" />
            <line className="s f thin c4" pathLength={1} x1="395" y1="640" x2="395" y2="800" />
            <line className="s f thin c4" pathLength={1} x1="320" y1="692" x2="470" y2="692" />
            <line className="s f c4" pathLength={1} x1="490" y1="720" x2="560" y2="720" />
            <circle className="dt f c4" cx="560" cy="720" r="2.5" />
            <path className="s f c4" pathLength={1} d="M70 640 L150 560 L250 560" />
            <path className="s f c4" pathLength={1} d="M250 553 h14 v14 h-14 Z" />
          </svg>
          <div className="mv-layer mv-labels" id="mv-near" aria-hidden="true">
            <svg className="mv-layer" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style={{ width: "100%", height: "100%" }}>
              <text className="lab" x="250" y="202">Deals</text>
              <text className="lab" x="1150" y="528">Clients</text>
              <text className="lab" x="490" y="746">Showings</text>
              <text className="lab" x="272" y="564">Signatures</text>
            </svg>
            <p className="mv-corner mv-tl">Marvberry, New York.<br />40.7128° N, 74.0060° W</p>
            <p className="mv-corner mv-tr">The Marvberry Suite<br />Designed around you.</p>
            <p className="mv-corner mv-bl">Deals · Paperwork<br />Client communication</p>
            <p className="mv-corner mv-br">01 / 12</p>
          </div>
          <div className="mv-layer mv-fog" aria-hidden="true" />
          <p className="mv-house">House of Marvberry</p>
          <div className="mv-content" id="hin">
            <h1 className="mv-h1">More time being the agent<br /><em>your clients chose.</em></h1>
            <p className="mv-sub">Marvberry brings your deals, paperwork and client communication into one private deal suite, so your time goes where it matters most.</p>
            <a className="mv-btn" href="#s4" onClick={discover}>Discover Marvberry</a>
          </div>
          <span className="mv-cue" id="hcue">
            <svg className="mv-arrow" aria-hidden="true" width="14" height="26" viewBox="0 0 14 26" fill="none" stroke="#B39762" strokeWidth="1"><path d="M7 1v23M1 18l6 6 6-6" /></svg>
          </span>
        </section>
      </header>

      <div className="bar" id="bar">
        <div className="bwm" role="img" aria-label="Marvberry" />
      </div>

      <nav className="menu" id="menu" aria-label="Main">
        <a href="/chat">Private fitting</a>
      </nav>

      <div className="spacer" />

      <main className="stack" id="stack">
        {/* 4 PROTECT YOUR SIGNATURE: builds her Marvberry Card, which is her booking page */}
        <section className="sheet" id="s4">
          <div className="inner two4">
            {/* One thing at a time, in the same spot, like turning a page */}
            <div className="copy">
              <div className="stage" key={step}>
                {step === 0 && (
                  <>
                    <p className="ey">Protect your signature.</p>
                    <h2>Grow without becoming generic.</h2>
                    <p className="body">When clients meet the real you, they remember you. Your Marvberry Card carries your name and your look into every booking, save and share, and shows you who&rsquo;s paying attention. So you can grow and still be the agent they came for.</p>
                    <button type="button" className="go" onClick={() => setStep(1)}>
                      Build your card
                    </button>
                  </>
                )}
                {step > 0 && (
                  <div className="prog" aria-label={`Step ${step} of 4`}>
                    <span>{step} of 4</span>
                    <i>
                      <b style={{ width: `${step * 25}%` }} />
                    </i>
                  </div>
                )}
                {step === 1 && (
                  <>
                    <h3 className="sh3">Your name, as clients know you.</h3>
                    <div className="fields">
                      <input ref={nameRef} autoFocus type="text" placeholder="Your name" aria-label="Your name" autoComplete="name" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
                      <input type="text" placeholder="Brokerage" aria-label="Brokerage" autoComplete="organization" maxLength={80} value={brokerage} onChange={(e) => setBrokerage(e.target.value)} />
                    </div>
                  </>
                )}
                {step === 2 && (
                  <>
                    <h3 className="sh3">Your logo or headshot.</h3>
                    <div className="kind" role="group" aria-label="Logo or headshot">
                      {(["logo", "headshot"] as const).map((k) => (
                        <button key={k} type="button" aria-pressed={kind === k} className={kind === k ? "on" : ""} onClick={() => {
                          setKind(k)
                          setLogo("")
                          setLogoName("")
                        }}>
                          {k === "logo" ? "Logo" : "Headshot"}
                        </button>
                      ))}
                    </div>
                    <label className="up">
                      <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={pickLogo} />
                      <span>{logo ? `Choose a different ${kind}` : `Upload your ${kind}`}</span>
                    </label>
                    <p className="fn">{logoName}</p>
                  </>
                )}
                {step === 3 && (
                  <>
                    <h3 className="sh3">Your colour.</h3>
                    <p className="hint">It goes on your buttons and the fine lines of your card.</p>
                    <div className="sw" role="group" aria-label="Your colour">
                      {COLOURS.map((c) => (
                        <button key={c} type="button" className={color === c ? "on" : ""} style={{ background: c }} aria-label={`Colour ${c}`} aria-pressed={color === c} onClick={() => setColor(c)} />
                      ))}
                      <label className="cu">
                        Custom
                        <input type="color" value={color} aria-label="Pick any colour" onChange={(e) => setColor(e.target.value)} />
                      </label>
                    </div>
                  </>
                )}
                {step === 4 && (
                  <form className="claim" action={submit}>
                    <h3 className="sh3">Claim your card.</h3>
                    <input name="email" type="email" placeholder="Email" aria-label="Email" autoComplete="email" required />
                    <input name="phone" type="tel" placeholder="Phone" aria-label="Phone" autoComplete="tel" required />
                    {state?.error && <p className="err" role="alert">{state.error}</p>}
                    <button type="submit" className="go" disabled={pending}>
                      {pending ? "Creating your card\u2026" : "Claim your card"}
                    </button>
                    <p className="fine">No payment. Just from us to you, for stopping by.</p>
                  </form>
                )}
                {step > 0 && (
                  <div className="nav">
                    <button type="button" className="back" onClick={() => setStep(step - 1)}>
                      Back
                    </button>
                    {step < 4 && (
                      <button type="button" className="go" disabled={step === 1 && !name.trim()} onClick={() => setStep(step + 1)}>
                        {step === 2 && !logo ? "Skip for now" : "Next"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="pvw soft" id="pvw">
              <div className="pv" id="pv" style={{ ["--ac" as string]: ac, ["--on" as string]: onAccent } as React.CSSProperties}>
                {/* her card */}
                <div className="bk" aria-label="Your Marvberry Card">
                  <div className="hero">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="ph" src={kind === "headshot" && mark ? mark : "/home/card-placeholder.jpg"} alt="" />
                    <div className="fade" />
                  </div>
                  <div className="in">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {kind === "logo" && mark && <img className="blogo" src={mark} alt="" />}
                    <p className="nm">{nm || "Your name"}</p>
                    <p className="ttl">{["Real estate agent", firm].filter(Boolean).join(" \u00b7 ")}</p>
                    <p className="t1i">Let&rsquo;s find the one</p>
                    <p className="t2i">that feels like home</p>
                    <div className="bts">
                      <div className="bt main">
                        <b>Let&rsquo;s talk about your next home</b>
                        <span>Choose a time that works for you</span>
                      </div>
                      <div className="bt">
                        <b>Not ready to book?</b>
                        <span>Leave your details and {f || "your agent"} will reach out</span>
                      </div>
                    </div>
                  </div>
                </div>
                {/* the time a client picks, in her colour */}
                <div className="bk b2" aria-label="Choosing a time on your card">
                  <div className="tt">
                    <span className="bk-back">&lsaquo;</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {kind === "logo" && mark ? <img className="tlogo" src={mark} alt="" /> : <span className="tnm">{nm || "Your name"}</span>}
                  </div>
                  <p className="th">Let&rsquo;s talk about your next home</p>
                  <p className="tsub">Choose a time that works for you</p>
                  <p className="tmo">December</p>
                  <div className="tdays">
                    {[["Wed", "2"], ["Thu", "3"], ["Fri", "4"], ["Mon", "7"], ["Tue", "8"]].map(([w, d]) => (
                      <span key={d} className={d === "3" ? "on" : ""}>
                        <small>{w}</small>
                        <b>{d}</b>
                      </span>
                    ))}
                  </div>
                  <p className="tday">Thu, Dec 3</p>
                  <div className="ttimes">
                    {["10:00 AM", "10:30 AM", "11:00 AM", "1:00 PM", "1:30 PM", "2:00 PM", "3:00 PM", "3:30 PM", "4:00 PM"].map((t) => (
                      <span key={t} className={t === "1:30 PM" ? "on" : ""}>{t}</span>
                    ))}
                  </div>
                  <div className="tgo">Continue</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5 NOT EVERYTHING NEEDS YOU */}
        <section className="sheet" id="s5">
          <div className="inner two">
            <div>
              <h2 className="mv r">Not everything in your business needs you. But everything should feel like you.</h2>
              <p className="body soft">Let Marvberry handle the work between booking and closing, from client follow-ups and paperwork to appointment reminders, while you focus on the moments that require your expertise.</p>
              <a className="try soft" href="/signup?try=diana">Try Diana for 7 days</a>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="dstill soft" src="/home/diana-chat.png" width={1620} height={1149} alt="Diana asks to follow up with a client about Saturday's showing, with a drafted message approved and sent." />
          </div>
        </section>

        {/* 6 LUXURY */}
        <section className="sheet" id="s6">
          <div className="inner center">
            <h2 className="mv g">Luxury is not just about what your clients see. It&rsquo;s how you make them feel.</h2>
            <p className="body soft">A fast reply means your client had to ask. Luxury is when they never have to. With Marvberry, you create that experience for every client, from the first appointment to closing.</p>
            {luxuryVideo ? (
              <div className="cine soft">
                <video ref={luxRef} src="/home/luxury.mp4" poster={luxuryPoster ? "/home/luxury-poster.jpg" : undefined} autoPlay muted loop playsInline preload="auto" aria-label="Marvberry on an iPad, resting on a sofa" />
              </div>
            ) : luxury ? (
              <div className="cine soft">
                <picture>
                  <source media="(max-width: 860px)" srcSet="/home/luxury-phone.jpg" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/home/luxury-desktop.jpg" alt="Marvberry on an iPad, resting on a sofa" />
                </picture>
              </div>
            ) : null}
          </div>
        </section>
        {/* CLIENT JOURNEY: rises over the luxury section */}
        <section className="sheet" id="s3">
          <div className="cj">
            <div className="cjv">
              <video ref={videoRef} src="/home/client-journey-wide.mp4" poster="/home/client-journey-wide-poster.jpg" autoPlay muted loop playsInline preload="auto" aria-label="A client's suite on their phone" />
            </div>
            <div className="cjc">
              <h2 className="mv r">This is what your client sees.</h2>
              <p className="body soft">Every home you send, every step and every document, in one private suite with your name on it.</p>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <a href="/privacy">Privacy policy</a>
      </footer>
      <style>{HV3_CSS}</style>
    </div>
  )
}
