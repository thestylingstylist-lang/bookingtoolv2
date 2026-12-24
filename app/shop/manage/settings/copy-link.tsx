"use client"

import { useState } from "react"

// Her invite link with one tap to copy it.
export default function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false)
  return (
    <div className="flex items-center gap-3 md:justify-end">
      <span className="min-w-0 truncate border-b border-[#CFCBC3] py-2 text-[13.5px] text-neutral-700">{url}</span>
      <button onClick={async () => { try { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2500) } catch {} }} className="h-11 shrink-0 bg-[#1C1B1A] px-6 text-sm text-white" style={done ? { background: "#D9D5CE", color: "#3b3935" } : undefined}>{done ? "Copied \u2713" : "Copy link"}</button>
    </div>
  )
}
