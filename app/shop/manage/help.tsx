"use client"

// Help in every store back office (and in the welcome questions): a conversation with a real person
// on the Marvberry team. Her messages and the team's replies sit in one thread, like a chat.
import { useEffect, useRef, useState, useTransition } from "react"
import { usePathname } from "next/navigation"
import { loadHelp, sendHelp, type HelpMsg } from "./help-actions"

const when = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })

export default function Help({ open, setOpen, topic }: { open: boolean; setOpen: (v: boolean) => void; topic?: string }) {
  const [msgs, setMsgs] = useState<HelpMsg[] | null>(null)
  const [text, setText] = useState("")
  const [err, setErr] = useState("")
  const [busy, start] = useTransition()
  const path = usePathname()
  const box = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (!open) return
    if (topic && !text) setText(`${topic}: `)
    loadHelp().then(setMsgs).catch(() => setMsgs([]))
    setTimeout(() => field.current?.focus(), 350)
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    addEventListener("keydown", esc)
    return () => removeEventListener("keydown", esc)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight }, [msgs])

  const send = () => {
    const body = text.trim()
    if (!body) return
    setErr("")
    start(async () => {
      const r = await sendHelp(body, path)
      if (r.ok) { setMsgs(r.msgs); setText("") } else setErr(r.error)
    })
  }

  return (
    <div className={"hp" + (open ? " on" : "")} aria-hidden={!open}>
      <div className="hp-dim" onClick={() => setOpen(false)} />
      <div role="dialog" aria-modal="true" aria-label="Talk to the Marvberry team" className="hp-card">
        <div className="hp-head">
          <img src="/support-avatar.jpg" alt="" className="hp-face" />
          <div className="hp-who">
            <p className="hp-name">Marvberry team</p>
            <p className="hp-note">A real person replies. We answer Monday to Friday.</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="hp-x">&times;</button>
        </div>
        <div ref={box} className="hp-thread">
          {!msgs || msgs.length === 0 ? (
            <div className="hp-bub team"><p>Hi! Ask us anything: setting up, bringing your store over, your first sale. We&rsquo;re here.</p></div>
          ) : msgs.map((m) => (
            <div key={m.id} className={"hp-bub " + (m.from_team ? "team" : "me")}>
              <p>{m.body}</p>
              <span>{when(m.created_at)}</span>
            </div>
          ))}
        </div>
        <div className="hp-write">
          <textarea ref={field} value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={4000} placeholder="Write a message…"
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send() } }} />
          <button type="button" onClick={send} disabled={busy || !text.trim()} aria-label="Send">{busy ? "…" : "Send"}</button>
        </div>
        {err && <p className="hp-err">{err}</p>}
        <p className="hp-foot">We&rsquo;ll reply right here, and by email.</p>
      </div>
      <style>{CSS}</style>
    </div>
  )
}

const CSS = String.raw`
.hp{position:fixed;inset:0;z-index:80;pointer-events:none;font-family:Jost,system-ui,sans-serif;font-weight:300;color:#1A1A1A}
.hp.on{pointer-events:auto}
.hp-dim{position:absolute;inset:0;background:rgba(26,26,26,.18);opacity:0;transition:opacity .3s}
.hp.on .hp-dim{opacity:1}
.hp-card{position:absolute;right:clamp(12px,2vw,28px);bottom:clamp(12px,2vw,28px);width:min(400px,calc(100vw - 24px));height:min(600px,calc(100vh - 24px));display:flex;flex-direction:column;background:#fff;border-radius:22px;box-shadow:0 24px 60px -18px rgba(26,26,26,.35);overflow:hidden;transform:translateY(24px) scale(.98);opacity:0;transition:transform .4s cubic-bezier(.2,.8,.2,1),opacity .3s}
.hp.on .hp-card{transform:none;opacity:1}
.hp-head{display:flex;align-items:center;gap:12px;padding:18px 18px 16px;background:#F7F4EF}
.hp-face{width:46px;height:46px;border-radius:50%;object-fit:cover;flex:none}
.hp-who{flex:1;min-width:0}
.hp-name{margin:0;font-family:"Cormorant Garamond",Georgia,serif;font-size:22px;line-height:1.1}
.hp-note{margin:2px 0 0;font-size:13px;color:#6B655C}
.hp-x{border:0;background:none;font-size:24px;line-height:1;color:#6B655C;cursor:pointer;align-self:flex-start}
.hp-thread{flex:1;overflow-y:auto;padding:18px;display:flex;flex-direction:column;gap:10px}
.hp-bub{max-width:82%;padding:10px 14px;border-radius:18px;font-size:14.5px;line-height:1.5}
.hp-bub p{margin:0;white-space:pre-wrap}
.hp-bub span{display:block;margin-top:4px;font-size:11px;opacity:.55}
.hp-bub.team{align-self:flex-start;background:#F2EEE8;border-bottom-left-radius:6px}
.hp-bub.me{align-self:flex-end;background:#1A1A1A;color:#fff;border-bottom-right-radius:6px}
.hp-write{display:flex;gap:10px;align-items:flex-end;padding:12px 14px;border-top:1px solid #EEEAE4}
.hp-write textarea{flex:1;resize:none;border:1px solid #E3DFD9;border-radius:14px;padding:10px 12px;font:inherit;font-size:14.5px;color:#1A1A1A;outline:none}
.hp-write textarea:focus{border-color:#1A1A1A}
.hp-write button{border:0;border-radius:999px;background:#1A1A1A;color:#fff;font:500 13.5px Jost,system-ui,sans-serif;padding:11px 18px;cursor:pointer}
.hp-write button:disabled{opacity:.4;cursor:default}
.hp-err{margin:0 16px 8px;font-size:13px;color:#A3392F}
.hp-foot{margin:0;padding:0 16px 14px;font-size:12px;color:#8A847A}
@media (prefers-reduced-motion:reduce){.hp-card,.hp-dim{transition:none}}
`
