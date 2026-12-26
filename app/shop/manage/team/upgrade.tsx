"use client"

// The plus on her team when her plan is for one person: it opens a short note about growing to a team plan.
import { useState } from "react"

export default function Upgrade({ seats, label, open: start = false, plus = false }: { seats: number; label?: string; open?: boolean; plus?: boolean }) {
  const [open, setOpen] = useState(start)
  return (
    <>
      {plus
        ? <button type="button" onClick={() => setOpen(true)} aria-label="Add a team member" className="grid h-9 w-9 place-items-center rounded-full border border-[#CFCAC2] text-[18px] leading-none text-lxink hover:border-lxink">+</button>
        : <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white">{label}</button>}
      {open && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-[rgba(24,20,16,.45)] p-5" onClick={() => setOpen(false)}>
          <div role="dialog" aria-label="Grow to a team plan" onClick={(e) => e.stopPropagation()} className="w-full max-w-[440px] bg-[#FBFAF8] p-8">
            <p className="m-0 text-[11px] uppercase tracking-[.2em] text-lxsoft">Team plan</p>
            <p className="m-0 mt-2 font-lux text-[30px] leading-tight text-lxink">Ready to grow your team?</p>
            <p className="m-0 mt-3 text-[14px] leading-relaxed text-lxink">Your plan is for {seats === 1 ? "one person" : `${seats} people`}. A team plan gives each person their own hours, their own services and their own place on your schedule, so clients can book them by name.</p>
            <div className="mt-6 flex items-center gap-4">
              <a href="mailto:team@marvberry.com?subject=Team%20plan" className="inline-flex rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline">Talk to us about a team plan</a>
              <button type="button" onClick={() => setOpen(false)} className="text-[13px] text-lxsoft">Not now</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
