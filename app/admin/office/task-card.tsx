"use client"
import { useState, useTransition } from "react"
import { approveTask, skipTask } from "./actions"
import type { Task } from "./data"

export default function TaskCard({ task }: { task: Task }) {
  const [subject, setSubject] = useState(task.subject)
  const [body, setBody] = useState(task.body)
  const [note, setNote] = useState<{ ok: boolean; message: string } | null>(null)
  const [busy, start] = useTransition()
  if (note?.ok) return <div className="rounded-2xl bg-white/80 p-5 text-sm text-[#1f5b33]">&#10003; {note.message} <span className="text-[#16151a]/50">({task.store})</span></div>
  return (
    <div className="rounded-2xl border border-white/80 bg-white/85 p-5 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[15px] font-semibold text-[#16151a]">{task.store}</p>
        <p className="text-xs text-[#16151a]/50">{task.why}</p>
      </div>
      <p className="mt-1 text-xs text-[#16151a]/50">To {task.to}</p>
      {task.who === "Camille" && (
        <input value={subject} onChange={(e) => setSubject(e.target.value)} className="mt-3 w-full rounded-lg border border-[#16151a]/12 px-3 py-2 text-sm font-medium outline-none focus:border-[#16151a]/50" />
      )}
      <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={Math.min(14, body.split("\n").length + 2)} className="mt-3 w-full resize-y rounded-lg border border-[#16151a]/12 px-3 py-2 text-sm leading-relaxed outline-none focus:border-[#16151a]/50" />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button disabled={busy} onClick={() => start(async () => setNote(await approveTask(task.id, task.to, subject, body, task.body)))} className="rounded-full bg-[#16151a] px-5 py-2 text-sm font-medium text-white disabled:opacity-50">{busy ? "Sending…" : "Approve and send"}</button>
        {task.who === "Camille" && <button disabled={busy} onClick={() => start(async () => { await skipTask(task.id); setNote({ ok: true, message: "Set aside for 5 days." }) })} className="text-sm text-[#16151a]/55 underline underline-offset-2">Not now</button>}
        {note && !note.ok && <span className="text-sm text-[#b42318]">{note.message}</span>}
      </div>
    </div>
  )
}
