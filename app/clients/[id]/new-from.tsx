"use client"

import { useEffect, useState, useTransition } from "react"
import { markActivitySeen, setFollowUp } from "./activity-actions"

// "New from Kelly": everything the client did since the agent last looked, in full,
// at the top of the jacket. Opening the jacket clears the gold marker, unless she keeps it for follow-up.

export type NewItem = {
  id: string
  kind: "note" | "offer" | "times" | "upload" | "booking"
  detail: string
  when: string // "Today, 2:14 PM"
  homeId: string | null
  homeStreet: string
  fresh: boolean // not seen before this visit
}

const KIND: Record<NewItem["kind"], string> = {
  note: "Note",
  offer: "Offer",
  times: "Showing times",
  upload: "Document",
  booking: "Booked",
}

// Opens the home's panel in the Homes section.
export function openHome(id: string) {
  window.dispatchEvent(new CustomEvent("mb-open-home", { detail: id }))
}

export default function NewFrom({ clientId, first, items: given, followUp }: { clientId: string; first: string; items: NewItem[]; followUp: boolean }) {
  // Held for the whole visit: marking it seen can refresh the page, and what she's reading must stay put.
  // The same document uploaded again counts once: only the latest stays (the list is newest first).
  const [items] = useState(() => {
    const seen = new Set<string>()
    return given.filter((i) => {
      if (i.kind !== "upload") return true
      const k = i.detail.replace(/^Uploaded /, "").replace(/\s*\(.*$/, "").toLowerCase()
      if (seen.has(k)) return false
      seen.add(k)
      return true
    })
  })
  const [follow, setFollow] = useState(followUp)
  const [pending, start] = useTransition()
  const unseen = items.some((i) => i.fresh)

  useEffect(() => {
    if (unseen) markActivitySeen(clientId).catch(() => {})
  }, [clientId, unseen])

  const [open, setOpen] = useState(false)
  if (!items.length) return null
  const who = first || "your client"

  // One quiet line: what came in, counted by kind. The full list opens only when asked.
  const counts = (Object.keys(KIND) as NewItem["kind"][])
    .map((k) => ({ k, n: items.filter((i) => i.kind === k).length }))
    .filter((c) => c.n > 0)
  const PLURAL: Record<NewItem["kind"], [string, string]> = {
    note: ["note", "notes"],
    offer: ["offer", "offers"],
    times: ["set of showing times", "sets of showing times"],
    upload: ["document", "documents"],
    booking: ["booking", "bookings"],
  }
  const summary = counts.map((c) => `${c.n} ${PLURAL[c.k][c.n === 1 ? 0 : 1]}`).join(", ")
  const lit = unseen || follow

  return (
    <section aria-label={`New from ${who}`} className="border-b border-lxhair px-5 py-3 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} className="flex items-center gap-2 text-left text-[13.5px] text-lxink">
          {lit && <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-lxgold" aria-hidden="true" />}
          <span>
            {unseen ? "New from" : follow ? "Following up with" : "Recent from"} {who}: <span className="text-lxsoft">{summary}</span>
          </span>
          <span className="text-[12.5px] text-lxsoft underline underline-offset-4">{open ? "Hide" : "Show"}</span>
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await setFollowUp(clientId, !follow)
              if (r.ok) setFollow(!follow)
            })
          }
          className="text-[12.5px] text-lxsoft hover:text-lxink disabled:opacity-50"
        >
          {follow ? "Done following up" : "Keep for follow-up"}
        </button>
      </div>
      {open && (
        <ul className="mt-2.5 divide-y divide-lxhair border-t border-lxhair">
          {items.map((i) => (
            <li key={i.id} className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:gap-5">
              <div className="shrink-0 text-[11px] uppercase tracking-[.12em] text-lxsoft sm:w-[120px]">{KIND[i.kind]}</div>
              <div className="min-w-0 flex-1">
                {i.homeId && i.homeStreet && (
                  <button type="button" onClick={() => openHome(i.homeId!)} className="mr-2 text-left text-[14px] font-semibold text-lxink underline-offset-4 hover:underline">
                    {i.homeStreet}
                  </button>
                )}
                <span className="whitespace-pre-wrap text-[14px] leading-[1.5] text-lxink">{i.kind === "note" ? `“${i.detail}”` : i.detail.replace(/^Uploaded /, "")}</span>
                <span className="ml-2 text-[12px] text-lxsoft">{i.when}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
