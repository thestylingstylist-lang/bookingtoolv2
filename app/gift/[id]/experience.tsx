"use client"
// The gift, opened in three quiet steps: the envelope, the note, then her website with one button to claim it.
import { useEffect, useRef, useState } from "react"
import { claimGift, markOpened } from "./actions"

type Props = { id: string; toName: string; fromName: string; message: string; months: number; claimed: boolean; store: string; url: string; done: string[]; left: { title: string; text: string }[] }
const mask = (e: string) => { const [u, d] = e.split("@"); return `${u.slice(0, 1)}${"•".repeat(Math.max(2, u.length - 1))}@${d}` }

export default function Experience(p: Props) {
  const [step, setStep] = useState<"closed" | "opening" | "note" | "site" | "mine">(p.claimed ? "site" : "closed")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [email, setEmail] = useState("")
  const frame = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.6)

  useEffect(() => {
    if (step !== "site") return
    const fit = () => { if (frame.current) setScale(frame.current.clientWidth / 1280) }
    fit(); window.addEventListener("resize", fit)
    return () => window.removeEventListener("resize", fit)
  }, [step])

  function open() {
    if (step !== "closed") return
    markOpened(p.id).catch(() => {})
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    setStep("opening")
    setTimeout(() => setStep("note"), still ? 0 : 1500)
  }
  async function claim() {
    setBusy(true); setErr("")
    const r = await claimGift(p.id).catch(() => ({ ok: false as const, error: "Something went wrong. Try again in a minute." }))
    setBusy(false)
    if (!r.ok) { setErr(r.error); return }
    setEmail(r.email); setStep("mine"); window.scrollTo({ top: 0, behavior: "smooth" })
  }

  return (
    <main className="gf">
      {(step === "closed" || step === "opening") && (
        <section className="gf-stage">
          <p className="gf-kick">A New Year gift</p>
          <button type="button" onClick={open} className={"gf-env" + (step === "opening" ? " is-open" : "")} aria-label="Open your gift">
            <span className="gf-back" />
            <span className="gf-card"><span className="gf-card-line">Happy New Year</span></span>
            <span className="gf-front"><span className="gf-to">{p.toName ? `For ${p.toName}` : "For you"}</span></span>
            <span className="gf-flap" />
            <span className="gf-seal">2027</span>
          </button>
          <p className="gf-hint">{step === "closed" ? "Tap to open" : "\u00a0"}</p>
        </section>
      )}

      {step === "note" && (
        <section className="gf-stage gf-in">
          <article className="gf-note">
            <p className="gf-kick">Happy New Year{p.toName ? `, ${p.toName}` : ""}</p>
            <p className="gf-msg">{p.message}</p>
            {p.fromName && <p className="gf-sign">{p.fromName}</p>}
          </article>
          <button type="button" onClick={() => { setStep("site"); window.scrollTo({ top: 0 }) }} className="gf-btn">See your gift</button>
        </section>
      )}

      {(step === "site" || step === "mine") && (
        <section className="gf-site gf-in">
          {step === "mine" ? (
            <header className="gf-head">
              <p className="gf-kick">It&rsquo;s yours</p>
              <h1 className="gf-h1">Welcome to your website</h1>
              <p className="gf-sub">We sent a link to {mask(email)}. Open it to step into your back office.</p>
              <div className="gf-row">
                <a href="/shop/login/google" className="gf-btn gf-ghost">Continue with Google</a>
                <a href="/shop/login" className="gf-link">Sign in another way</a>
              </div>
            </header>
          ) : (
            <header className="gf-head">
              <p className="gf-kick">Your gift</p>
              <h1 className="gf-h1">{p.store}</h1>
              <p className="gf-sub">{p.claimed ? "This website has been claimed. Sign in with the email it was sent to." : "Your website is ready, and it\u2019s yours."}</p>
            </header>
          )}

          <div className="gf-browser">
            <div className="gf-bar"><i /><i /><i /><span>{p.store}</span></div>
            <div ref={frame} className="gf-view" style={{ height: 720 * scale }}>
              <iframe src={p.url} title={p.store} style={{ width: 1280, height: 720, transform: `scale(${scale})` }} loading="lazy" />
            </div>
          </div>
          <a href={p.url} target="_blank" rel="noreferrer" className="gf-link gf-look">Look around your website</a>

          {step === "site" && <>
            <div className="gf-cols">
              <div>
                <p className="gf-kick">Already done for you</p>
                <ul className="gf-list">{p.done.map((d) => <li key={d}><span className="gf-tick">✓</span>{d}</li>)}</ul>
              </div>
              {p.left.length > 0 && <div>
                <p className="gf-kick">What&rsquo;s left for you</p>
                {p.left.map((l) => <div key={l.title} className="gf-left"><p className="gf-left-t">{l.title}</p><p className="gf-left-p">{l.text}</p></div>)}
              </div>}
            </div>
            <p className="gf-next">Once you&rsquo;re in, we&rsquo;ll help you with your marketing, so the people who need you can find you.</p>
            <div className="gf-claim">
              {p.claimed ? <a href="/shop/login" className="gf-btn">Sign in</a> : <button type="button" onClick={claim} disabled={busy} className="gf-btn">{busy ? "Making it yours…" : "Claim your website"}</button>}
              {err && <p className="gf-err">{err}</p>}
              {!p.claimed && <p className="gf-fine">{p.months === 1 ? "Your first month" : `Your first ${p.months} months`} {p.fromName ? `is a gift from ${p.fromName}` : "is a gift"}. After that, it&rsquo;s $9.99 a month. Nothing to pay today, no card needed, and we&rsquo;ll remind you two weeks before.</p>}
            </div>
          </>}
        </section>
      )}

      <style>{`
        .gf{min-height:100vh;background:#F3EEE7;color:#22201D;font-family:Jost,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
        .gf-stage{min-height:100vh;display:grid;place-items:center;align-content:center;gap:28px;padding:48px 24px;text-align:center}
        .gf-kick{margin:0;font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:#8A857D}
        .gf-hint{margin:0;font-size:13px;color:#8A857D;letter-spacing:.04em}
        .gf-env{position:relative;width:min(84vw,460px);aspect-ratio:3/2;border:0;padding:0;background:none;cursor:pointer;perspective:1200px}
        .gf-back,.gf-front,.gf-flap{position:absolute;left:0;right:0;display:block}
        .gf-back{inset:0;background:#E4DACC;border-radius:6px}
        .gf-card{position:absolute;left:7%;right:7%;top:8%;bottom:8%;background:#FFFDF9;border-radius:4px;box-shadow:0 1px 2px rgba(34,32,29,.06);display:grid;place-items:center;opacity:0;transition:transform 1s cubic-bezier(.2,.7,.2,1) .45s,opacity .2s .3s;z-index:1}
        .gf-card-line{font-family:'Cormorant Garamond',serif;font-size:clamp(20px,4vw,28px);font-style:italic;color:#22201D}
        .gf-front{inset:0;z-index:2;background:linear-gradient(160deg,#EBE2D6,#E2D8CA);clip-path:polygon(0 30%,50% 64%,100% 30%,100% 100%,0 100%);border-radius:6px;display:flex;align-items:flex-end;justify-content:center;padding-bottom:9%}
        .gf-to{font-family:'Mrs Saint Delafield',cursive;font-size:clamp(34px,7vw,48px);color:#22201D;line-height:1}
        .gf-flap{top:0;height:66%;z-index:3;background:#DDD2C3;clip-path:polygon(0 0,100% 0,50% 98%);transform-origin:top center;transition:transform .7s cubic-bezier(.5,0,.3,1),z-index 0s .35s;border-radius:6px 6px 0 0}
        .gf-seal{position:absolute;left:50%;top:58%;z-index:4;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:#7E6262;color:#F6EFE8;display:grid;place-items:center;font-family:'Cormorant Garamond',serif;font-size:15px;letter-spacing:.08em;box-shadow:0 2px 6px rgba(60,40,40,.22);transition:opacity .3s,transform .3s}
        .gf-env:hover .gf-seal{transform:scale(1.04)}
        .gf-env.is-open .gf-seal{opacity:0;transform:scale(.8)}
        .gf-env.is-open .gf-flap{transform:rotateX(180deg);z-index:0}
        .gf-env.is-open .gf-card{transform:translateY(-46%);opacity:1}
        .gf-in{animation:gfIn .9s cubic-bezier(.2,.7,.2,1) both}
        @keyframes gfIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
        .gf-note{width:min(100%,640px);background:#FFFDF9;padding:clamp(36px,7vw,72px) clamp(28px,7vw,76px);text-align:left;box-shadow:0 1px 2px rgba(34,32,29,.05),0 24px 60px -30px rgba(34,32,29,.25)}
        .gf-msg{margin:22px 0 0;white-space:pre-line;font-family:'Cormorant Garamond',serif;font-size:clamp(20px,2.6vw,25px);line-height:1.5;color:#22201D}
        .gf-sign{margin:26px 0 0;font-family:'Mrs Saint Delafield',cursive;font-size:clamp(44px,6vw,58px);line-height:1;color:#22201D}
        .gf-btn{display:inline-flex;align-items:center;justify-content:center;border:0;border-radius:999px;background:#22201D;color:#fff;padding:16px 34px;font:inherit;font-size:14px;letter-spacing:.04em;cursor:pointer;text-decoration:none}
        .gf-btn:disabled{opacity:.6}
        .gf-ghost{background:#fff;color:#22201D;border:1px solid #D9D2C8}
        .gf-link{color:#22201D;font-size:14px;text-underline-offset:4px}
        .gf-site{width:min(100% - 48px,1180px);margin:0 auto;padding:clamp(48px,8vw,96px) 0 96px}
        .gf-head{text-align:center;display:grid;gap:14px;justify-items:center;margin-bottom:clamp(36px,5vw,56px)}
        .gf-h1{margin:0;font-family:'Cormorant Garamond',serif;font-weight:400;font-size:clamp(40px,6vw,72px);line-height:1.02}
        .gf-sub{margin:0;max-width:560px;font-size:16px;line-height:1.6;color:#5C5852}
        .gf-row{display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:center;margin-top:8px}
        .gf-browser{background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 30px 80px -40px rgba(34,32,29,.35),0 1px 2px rgba(34,32,29,.06)}
        .gf-bar{display:flex;align-items:center;gap:6px;padding:12px 16px;border-bottom:1px solid #EFEAE3}
        .gf-bar i{width:9px;height:9px;border-radius:50%;background:#E4DED6}
        .gf-bar span{margin-left:12px;font-size:12px;color:#8A857D}
        .gf-view{position:relative;overflow:hidden}
        .gf-view iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0}
        .gf-look{display:block;text-align:center;margin-top:18px}
        .gf-cols{display:grid;gap:40px;margin-top:clamp(48px,6vw,72px);grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
        .gf-list{list-style:none;margin:16px 0 0;padding:0}
        .gf-list li{display:flex;gap:14px;align-items:baseline;padding:13px 0;border-bottom:1px solid #E3DCD2;font-family:'Cormorant Garamond',serif;font-size:22px}
        .gf-tick{font-family:Jost,sans-serif;font-size:12px;color:#7E6262}
        .gf-left{margin-top:16px;padding:20px 0;border-top:1px solid #E3DCD2}
        .gf-left-t{margin:0;font-family:'Cormorant Garamond',serif;font-size:24px}
        .gf-left-p{margin:8px 0 0;font-size:14.5px;line-height:1.65;color:#5C5852}
        .gf-next{margin:clamp(48px,6vw,64px) auto 0;max-width:620px;text-align:center;font-family:'Cormorant Garamond',serif;font-style:italic;font-size:clamp(22px,2.6vw,28px);line-height:1.4}
        .gf-claim{display:grid;justify-items:center;gap:12px;margin-top:32px}
        .gf-err{margin:0;color:#A4453A;font-size:14px}
        .gf-fine{margin:4px 0 0;max-width:420px;text-align:center;font-size:12.5px;line-height:1.6;color:#8A857D}
        @media (prefers-reduced-motion: reduce){.gf-in{animation:none}.gf-card,.gf-flap,.gf-seal{transition:none}}
      `}</style>
    </main>
  )
}
