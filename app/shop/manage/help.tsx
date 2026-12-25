"use client"

// The Help button in every store back office: a quiet line at the bottom corner that opens a short note to Marvberry.
import { useActionState, useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { sendHelp } from "./help-actions"

export default function Help() {
  const [open, setOpen] = useState(false)
  const [state, act, busy] = useActionState(sendHelp, null)
  const path = usePathname()
  useEffect(() => { const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); addEventListener("keydown", esc); return () => removeEventListener("keydown", esc) }, [])
  return (
    <>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full border border-lxink bg-[#FBFAF8] px-4 py-2.5 text-[13px] text-lxink shadow-[0_2px_12px_rgba(0,0,0,.06)]">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01" /></svg>
        Help
      </button>
      {open && (
        <div role="dialog" aria-label="Help" className="fixed bottom-20 right-5 z-40 w-[min(380px,calc(100vw-40px))] border border-[#E3DFD9] bg-[#FBFAF8] p-6 shadow-[0_10px_40px_rgba(0,0,0,.08)]">
          <div className="flex items-start justify-between">
            <p className="m-0 font-lux text-[24px] text-lxink">How can we help?</p>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="text-[18px] leading-none text-lxsoft">×</button>
          </div>
          {state?.ok ? (
            <p className="mt-4 text-[14px] text-lxink">Thank you. We have your note, and we&rsquo;ll reply to your email soon.</p>
          ) : (
            <form action={act} className="mt-4">
              <input type="hidden" name="where" value={path} />
              <textarea name="message" required rows={5} placeholder="Tell us what's going on, or what you're trying to do." className="w-full resize-none border-0 border-b border-[#CFCAC2] bg-transparent p-0 pb-2 text-[14px] text-lxink outline-none placeholder:text-lxsoft focus:border-lxink" />
              {state?.error && <p className="mt-2 text-[12.5px] text-[#B4553D]">{state.error}</p>}
              <div className="mt-4 flex items-center justify-between">
                <span className="text-[12px] text-lxsoft">We reply by email.</span>
                <button disabled={busy} className="rounded-full bg-lxink px-5 py-2 text-[13px] text-white disabled:opacity-50">{busy ? "Sending…" : "Send"}</button>
              </div>
            </form>
          )}
        </div>
      )}
    </>
  )
}
