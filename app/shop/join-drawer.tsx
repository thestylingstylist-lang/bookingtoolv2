"use client"

import { useEffect, useState } from "react"
import WaitlistForm from "./waitlist-form"

// The sign-up slides in from the left when they tap any "Hold my spot" button. On a phone it fills the screen.
export default function JoinDrawer({ stripeKey, refSlug, inviter }: { stripeKey: string; refSlug: string; inviter: string }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("[data-join],a[href='#join']")
      if (a) { e.preventDefault(); setOpen(true) }
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }
    document.addEventListener("click", onClick)
    document.addEventListener("keydown", onKey)
    return () => { document.removeEventListener("click", onClick); document.removeEventListener("keydown", onKey) }
  }, [])
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; return () => { document.body.style.overflow = "" } }, [open])
  return (
    <div className={"jd" + (open ? " on" : "")} aria-hidden={!open}>
      <div className="jd-back" onClick={() => setOpen(false)} />
      <aside className="jd-panel" role="dialog" aria-label="Hold my spot">
        <button className="jd-x" onClick={() => setOpen(false)} aria-label="Close">&times;</button>
        <p className="lab">{inviter ? `Invited by ${inviter}` : "New Year\u2019s price"}</p>
        <h2 className="jd-h">Hold my spot</h2>
        <p className="jd-p">$9.99 a month. Spots open in the new year and they&rsquo;re limited, first come, first served.</p>
        <WaitlistForm stripeKey={stripeKey} refSlug={refSlug} inviter={inviter} />
      </aside>
      <style>{JD_CSS}</style>
    </div>
  )
}

const JD_CSS = String.raw`
.jd{position:fixed;inset:0;z-index:80;pointer-events:none}
.jd.on{pointer-events:auto}
.jd-back{position:absolute;inset:0;background:rgba(20,18,15,.45);opacity:0;transition:opacity .3s}
.jd.on .jd-back{opacity:1}
.jd-panel{position:absolute;left:0;top:0;height:100%;width:min(560px,92vw);overflow-y:auto;background:var(--cream,#F6F2EA);padding:56px clamp(24px,4vw,48px) 48px;transform:translateX(-100%);transition:transform .38s cubic-bezier(.2,.7,.2,1);box-shadow:20px 0 60px rgba(0,0,0,.18)}
.jd.on .jd-panel{transform:none}
.jd-x{position:absolute;top:16px;right:18px;width:44px;height:44px;border:0;background:none;font-size:30px;line-height:1;color:var(--soft);cursor:pointer}
.jd-h{margin:10px 0 0;font:400 44px/1.05 var(--serif);color:var(--ink)}
.jd-p{margin:12px 0 24px;font:400 14px/1.65 var(--mono);color:var(--soft)}
@media(max-width:640px){.jd-panel{width:100vw;padding:56px 20px 40px;box-shadow:none}}
`
