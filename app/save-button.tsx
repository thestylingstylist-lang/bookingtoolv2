"use client"

import { useEffect, useRef, useState } from "react"
import { useFormStatus } from "react-dom"

// A Save button that shows it worked: "Saving…" while it goes, then a grey "Saved ✓" for a few seconds.
export default function SaveButton({ className = "", children, style }: { className?: string; children: React.ReactNode; style?: React.CSSProperties }) {
  const { pending } = useFormStatus()
  const [done, setDone] = useState(false)
  const was = useRef(false)
  useEffect(() => {
    if (was.current && !pending) { setDone(true); const t = setTimeout(() => setDone(false), 2500); was.current = false; return () => clearTimeout(t) }
    if (pending) was.current = true
  }, [pending])
  return (
    <button type="submit" disabled={pending} className={className} style={{ ...style, ...(done ? { background: "#D9D5CE", color: "#3b3935" } : {}), ...(pending ? { opacity: 0.6 } : {}), transition: "background .2s, color .2s" }}>
      {pending ? "Saving…" : done ? "Saved \u2713" : children}
    </button>
  )
}
