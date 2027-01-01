// Send feedback from the store back office: the agents' feedback box, in the shop's colours.
"use client"

import { useState, useRef, useEffect } from "react"
import { createPortal } from "react-dom"
import { useFormState, useFormStatus } from "react-dom"
import { sendShopFeedback as sendFeedback, type FeedbackResult } from "./feedback-actions"

function SubmitBtn() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="rounded-full bg-lxink px-5 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
    >
      {pending ? "Sending…" : "Send feedback"}
    </button>
  )
}

// A link in a Marvberry email can open this straight away (?feedback=1). The menu renders twice (phone and desktop), so only one opens.
let autoOpened = false

export default function ShopFeedback({ collapsed = false }: { collapsed?: boolean }) {
  const [open, setOpen] = useState(false)
  const [state, action] = useFormState<FeedbackResult | null, FormData>(sendFeedback, null)
  const formRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    const go = () => { if (autoOpened) return; autoOpened = true; setOpen(true) }
    if (new URLSearchParams(location.search).get("feedback") === "1") go()
    addEventListener("mb-feedback", go)
    return () => removeEventListener("mb-feedback", go)
  }, [])

  // Clear the box after a successful send.
  useEffect(() => {
    if (state?.ok) formRef.current?.reset()
  }, [state])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Send feedback"
        className={
          collapsed
            ? "group relative flex h-10 w-10 items-center justify-center rounded-lg text-lxink/60 transition-colors hover:bg-white/70 hover:text-lxink"
            : "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-lxink/60 transition-colors hover:bg-white/70 hover:text-lxink"
        }
      >
        <svg width={collapsed ? 20 : 18} height={collapsed ? 20 : 18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
          <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4L3 21l1.1-3.6A8.4 8.4 0 1 1 21 11.5z" />
        </svg>
        {!collapsed && "Send feedback"}
      </button>

      {open && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/30 p-4 sm:items-center" onClick={() => setOpen(false)}>
          <div className="relative w-full max-w-md overflow-hidden rounded-[22px] bg-white p-7 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-lux text-[26px] font-normal leading-tight text-lxink">Help us build <em className="italic">your</em> Marvberry</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-lxink/60">
              Tell us what you’d love to see, or what to take away, to make
              Marvberry feel more like yours. The things that help you sell
              more and run your business smoother. We read every note, and
              updates land fast.
            </p>
            <form ref={formRef} action={action} className="mt-4">
              <textarea
                name="message"
                rows={5}
                required
                autoFocus
                placeholder="I wish Marvberry could…"
                className="w-full resize-none rounded-lg border border-lxink/15 p-3 text-sm text-lxink outline-none focus:border-lxink"
              />
              {state && (
                <p className={"mt-2 text-sm " + (state.ok ? "text-lxink" : "text-[#A3392F]")}>
                  {state.message}
                </p>
              )}
              <div className="mt-4 flex items-center justify-end gap-2">
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3.5 py-2 text-sm text-lxink/60 hover:text-lxink">
                  Close
                </button>
                <SubmitBtn />
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
