"use client"
// Guided start: on the first visit, Diana opens the conversation herself and asks where to begin.
import { useEffect } from "react"
import { GUIDED_EVENT } from "../assistant"

export default function GuidedStart({ name }: { name: string }) {
  useEffect(() => {
    const t = window.setTimeout(() => window.dispatchEvent(new Event(GUIDED_EVENT)), 900)
    return () => window.clearTimeout(t)
  }, [])
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(GUIDED_EVENT))}
      className="mt-8 self-start border-b border-lxgold pb-0.5 text-[15px] text-lxink"
    >
      Talk with {name}
    </button>
  )
}
