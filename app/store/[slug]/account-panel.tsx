"use client"

// The shop account door: the person icon slides out a sign-in panel over the store, like the bag.
// Members have their own full-page door; it's one account behind both.
import { useEffect } from "react"
import SignIn from "./members/signin"
import { MB_CSS } from "./members/shell"
import { SI_CSS } from "./members/signin-page"

export function AccountPanel({ slug, open, close, members = false, photo, join }: { slug: string; open: boolean; close: () => void; members?: boolean; photo?: string | null; join?: string }) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close()
    addEventListener("keydown", esc)
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", esc) }
  }, [open, close])
  if (!open) return null
  // The members' door: the full sign-in with her photo, sliding in from the right over the store.
  if (members) return (
    <div className="ap-wrap">
      <div className="mb si-page ap-full" role="dialog" aria-label="Members sign in">
        <button className="si-photo" onClick={close} aria-label="Close">{photo ? <img src={photo} alt="" /> : null}</button>
        <div className="si-side">
          <button className="ap-x" onClick={close} aria-label="Close">&times;</button>
          <span className="mb-mark">&nbsp;</span>
          <div className="si-body">
            <span className="k">Members</span>
            <h1 className="serif">Welcome.</h1>
            <p className="mute" style={{ margin: "0 0 22px" }}>Your members&rsquo; area.</p>
            <SignIn slug={slug} next="members" join={join} />
          </div>
        </div>
      </div>
      <style>{MB_CSS + SI_CSS + AP_CSS}</style>
    </div>
  )
  return (
    <div className="ap-wrap" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="mb ap" role="dialog" aria-label="Your account">
        <button className="ap-x" onClick={close} aria-label="Close">&times;</button>
        <span className="k">Your account</span>
        <h2 className="serif">Welcome.</h2>
        <p className="mute" style={{ margin: "0 0 18px" }}>Your orders and downloads, all in one place.</p>
        <SignIn slug={slug} next="account" />
      </div>
      <style>{MB_CSS + SI_CSS + AP_CSS}</style>
    </div>
  )
}

const AP_CSS = `
.ap-wrap{position:fixed;inset:0;z-index:75;display:flex;justify-content:flex-end;background:rgba(24,20,16,.5);animation:apf .3s ease}
.mb.ap{display:block;min-height:0;width:min(480px,100%);height:100%;overflow:auto;padding:56px clamp(24px,4vw,48px) 40px;position:relative;animation:aps .45s cubic-bezier(.2,.7,.2,1)}
.mb.ap-full{position:fixed;inset:0;width:100%;height:100%;overflow:auto;animation:aps2 .55s cubic-bezier(.2,.7,.2,1)}
.ap-full .si-photo{border:0;padding:0;cursor:pointer}
@keyframes aps2{from{transform:translateX(100%)}}
.ap h2{font-size:46px;line-height:1;margin:10px 0 8px}
.ap-x{position:absolute;top:18px;right:18px;width:44px;height:44px;background:none;border:0;font-size:28px;line-height:1;color:var(--mute);cursor:pointer}
.ap-x:hover{color:var(--ink)}
@keyframes apf{from{opacity:0}}
@keyframes aps{from{transform:translateX(40px);opacity:.4}}
@media (prefers-reduced-motion:reduce){.ap-wrap,.mb.ap,.mb.ap-full{animation:none}}
`
