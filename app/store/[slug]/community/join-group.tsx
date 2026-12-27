"use client"
import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { joinGroup } from "./actions"

export default function JoinGroup({ slug, id, open, pending }: { slug: string; id: string; open: boolean; pending: boolean }) {
  const [asked, setAsked] = useState(pending)
  const [busy, start] = useTransition()
  const router = useRouter()
  if (asked) return <p className="mute" style={{ marginTop: 34, fontSize: 15 }}>You&rsquo;ve asked to join. You&rsquo;ll get in as soon as it&rsquo;s approved.</p>
  return (
    <button type="button" disabled={busy} onClick={() => start(async () => { const r = await joinGroup(slug, id); if (r.status === "in") router.refresh(); else if (r.ok) setAsked(true) })}
      style={{ marginTop: 34, background: "var(--ink)", color: "#fff", border: 0, padding: "15px 30px", font: "400 14px Jost, system-ui, sans-serif", cursor: "pointer" }}>
      {busy ? "One moment…" : open ? "Join this group" : "Ask to join"}
    </button>
  )
}
