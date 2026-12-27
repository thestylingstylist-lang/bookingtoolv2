"use client"
import { useState } from "react"
import Link from "next/link"
import { readPeople, type PeopleFile } from "@/lib/client-import"
import { importPeople } from "./actions"

const HOW: [string, string][] = [
  ["Your client list", "In Acuity, open Clients, then choose Import/Export and Export. Your list downloads as a spreadsheet file with names, emails, phones and notes."],
  ["Your visit history", "In Acuity, open Reports, then Import/Export. Pick Export appointments, choose all dates, and download it. Your past visits fill in each client's history here, so you can see who comes most."],
]

export default function Importer() {
  const [file, setFile] = useState<PeopleFile | null>(null)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [done, setDone] = useState<{ clients: number; visits: number } | null>(null)
  const [err, setErr] = useState("")
  const box = "border-t border-[#E3DFD9] pt-6"
  const lab = "text-[11px] uppercase tracking-[.2em] text-[#8a857d]"

  async function read(f: File | undefined) {
    setErr(""); setDone(null)
    if (!f) return
    const r = readPeople(await f.text())
    if (r.kind === "none") { setErr("We couldn't find any clients in that file. Make sure it's the client list or the appointments export (a .csv file)."); setFile(null); return }
    setFile(r)
  }
  async function go() {
    if (!file) return
    setBusy(true); setErr(""); setProgress(0)
    let clients = 0, visits = 0
    try {
      for (let i = 0; i < file.people.length; i += 250) { const r = await importPeople(file.people.slice(i, i + 250), []); clients += r.clients; setProgress(file.visits.length ? (i + 250) / file.people.length / 2 : (i + 250) / file.people.length) }
      for (let i = 0; i < file.visits.length; i += 250) { const r = await importPeople([], file.visits.slice(i, i + 250)); visits += r.visits; setProgress(0.5 + (i + 250) / file.visits.length / 2) }
      setDone({ clients, visits })
    } catch { setErr(`Something stopped partway. ${clients} clients came over. Choose the file again to bring the rest; nobody is added twice.`) }
    setBusy(false)
  }

  if (done) return (
    <div className={box}>
      <p className="m-0 font-lux text-[30px] text-lxink">{done.clients} clients are here{done.visits ? `, with ${done.visits} visits` : ""}.</p>
      <p className="mt-2 text-[15px] text-lxsoft">Anyone already in your list was left as they were. Now you can see who comes most, who&rsquo;s due back, and who to thank.</p>
      <Link href="/shop/manage/clients" className="mt-6 inline-flex rounded-full bg-lxink px-6 py-3 text-[14px] text-white no-underline">See your clients</Link>
    </div>
  )

  return (
    <div className="grid gap-10">
      {!file && <>
        <div className={box}>
          <p className="m-0 max-w-[640px] text-[16px] leading-relaxed text-lxink">Bring the people who already book with you. Download your client list from Acuity, then drop it here. If you also bring your visit history, each client comes with the services they&rsquo;ve had.</p>
          <label className="mt-6 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed border-[#CFCBC3] bg-[#FBFAF8] px-6 py-14 text-center hover:border-lxink">
            <span className="font-lux text-[26px] text-lxink">Choose your file</span>
            <span className="text-[13.5px] text-lxsoft">Your client list or your appointments, as a .csv file</span>
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => read(e.target.files?.[0])} />
          </label>
          {err && <p className="mt-3 text-[14px] text-[#A6452F]">{err}</p>}
        </div>
        <div className={box}>
          <p className={lab}>Where to find them in Acuity</p>
          <div className="mt-4 grid gap-6 md:grid-cols-2">{HOW.map(([n, t]) => <div key={n}><p className="m-0 font-lux text-[22px] text-lxink">{n}</p><p className="mt-1 text-[14px] leading-relaxed text-lxsoft">{t}</p></div>)}</div>
        </div>
      </>}

      {file && <>
        <div className={box + " flex flex-wrap items-end justify-between gap-4"}>
          <div><p className={lab}>{file.kind === "appointments" ? "Visit history" : "Client list"}</p>
            <p className="m-0 mt-1 font-lux text-[30px] text-lxink">{file.people.length} clients{file.visits.length ? ` and ${file.visits.length} visits` : ""} found</p></div>
          <button type="button" onClick={() => setFile(null)} className="text-[13.5px] text-lxsoft">Choose a different file</button>
        </div>
        <div className="grid gap-x-10 md:grid-cols-2">
          {file.people.slice(0, 12).map((p, i) => (
            <div key={i} className="flex items-baseline justify-between gap-4 border-b border-[#ECE8E2] py-3">
              <span className="font-lux text-[19px] text-lxink">{p.name}</span>
              <span className="truncate text-[13px] text-lxsoft">{p.email || p.phone}</span>
            </div>))}
        </div>
        {file.people.length > 12 && <p className="-mt-6 text-[13px] text-lxsoft">And {file.people.length - 12} more.</p>}
        <div className="flex flex-wrap items-center gap-5">
          <button type="button" disabled={busy} onClick={go} className="rounded-full bg-lxink px-7 py-3.5 text-[14px] text-white disabled:opacity-50">{busy ? `Bringing them over… ${Math.min(100, Math.round(progress * 100))}%` : "Bring them over"}</button>
          <span className="text-[13px] text-lxsoft">Nobody is added twice.</span>
        </div>
        {err && <p className="text-[14px] text-[#A6452F]">{err}</p>}
      </>}
    </div>
  )
}
