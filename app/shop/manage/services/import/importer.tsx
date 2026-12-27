"use client"
import { useState } from "react"
import Link from "next/link"
import type { IncomingService } from "@/lib/service-import"
import { readLink, importServices } from "./actions"

const usd = (c: number) => (c ? `$${(c / 100).toFixed(c % 100 ? 2 : 0)}` : "Price on request")
const time = (m: number) => [Math.floor(m / 60) && `${Math.floor(m / 60)} h`, m % 60 && `${m % 60} min`].filter(Boolean).join(" ")

export default function Importer() {
  const [link, setLink] = useState("")
  const [items, setItems] = useState<IncomingService[]>([])
  const [skip, setSkip] = useState<Set<string>>(new Set())
  const [deposit, setDeposit] = useState("")
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [done, setDone] = useState<{ saved: number; skipped: number } | null>(null)

  async function read() {
    setErr(""); setBusy(true)
    const r = await readLink(link).catch(() => ({ error: "Something went wrong. Try again." } as { items?: IncomingService[]; error?: string }))
    setBusy(false)
    if (r.error || !r.items) { setErr(r.error || "Something went wrong."); return }
    setItems(r.items); setSkip(new Set(r.items.filter((s) => s.addon).map((s) => s.key)))
  }
  async function go() {
    setErr(""); setBusy(true)
    try { setDone(await importServices(items.filter((s) => !skip.has(s.key)), Math.round((parseFloat(deposit.replace(/[$,]/g, "")) || 0) * 100))) }
    catch { setErr("Something stopped. Try again.") }
    setBusy(false)
  }
  const box = "border-t border-[#E3DFD9] pt-6"
  const lab = "text-[11px] uppercase tracking-[.2em] text-[#8a857d]"
  const chosen = items.length - skip.size
  const cats = [...new Set(items.map((s) => s.category))]

  if (done) return (
    <div className={box}>
      <p className="m-0 font-lux text-[30px] text-lxink">{done.saved} services are on your menu.</p>
      <p className="mt-2 text-[15px] text-lxsoft">{done.skipped ? `${done.skipped} were already there, so we left them as they were. ` : ""}Clients can book them now. Open any service to add a photo or change the price.</p>
      <Link href="/shop/manage/services" className="mt-6 inline-flex rounded-full bg-lxink px-6 py-3 text-[14px] text-white no-underline">See your services</Link>
    </div>
  )

  return (
    <div className="grid gap-10">
      {!items.length && <div className={box}>
        <p className="m-0 max-w-[640px] text-[16px] leading-relaxed text-lxink">Moving from Acuity? Paste the link your clients use to book with you. Your services come over with their names, prices, times and descriptions. Nothing changes on Acuity.</p>
        <form onSubmit={(e) => { e.preventDefault(); if (link.trim()) read() }} className="mt-6 flex flex-wrap items-end gap-4">
          <label className="grid min-w-[280px] flex-1 gap-1.5"><span className={lab}>Your booking link</span>
            <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="yourname.as.me" inputMode="url" className="border-0 border-b border-[#CFCBC3] bg-transparent py-2 text-[17px] text-lxink outline-none focus:border-lxink" /></label>
          <button disabled={busy || !link.trim()} className="rounded-full bg-lxink px-7 py-3.5 text-[14px] text-white disabled:opacity-50">{busy ? "Reading your page…" : "Find my services"}</button>
        </form>
        {err && <p className="mt-3 text-[14px] text-[#A6452F]">{err}</p>}
        <p className="mt-8 max-w-[640px] text-[13.5px] leading-relaxed text-lxsoft">Where to find it: in Acuity, go to Scheduling Page, then copy the link at the top. Or open your Instagram link in bio and copy the booking page address.</p>
      </div>}

      {items.length > 0 && <>
        <div className={box + " flex flex-wrap items-end justify-between gap-4"}>
          <div><p className={lab}>From Acuity</p><p className="m-0 mt-1 font-lux text-[30px] text-lxink">{items.filter((s) => !s.addon).length} services found{items.some((s) => s.addon) ? ` and ${items.filter((s) => s.addon).length} add-ons` : ""}</p></div>
          <button type="button" onClick={() => { setItems([]); setErr("") }} className="text-[13.5px] text-lxsoft">Use a different link</button>
        </div>
        {cats.map((c) => (
          <div key={c}>
            <p className={lab}>{c}</p>
            {c === "Add-ons" && <p className="m-0 mt-1 text-[13px] text-lxsoft">Extras clients add to a service on Acuity. They&rsquo;re left behind unless you tap them in, then they show as their own services.</p>}
            <div className="mt-3 grid gap-x-10 md:grid-cols-2">
              {items.filter((s) => s.category === c).map((s) => { const off = skip.has(s.key); return (
                <button key={s.key} type="button" onClick={() => setSkip((x) => { const n = new Set(x); if (n.has(s.key)) n.delete(s.key); else n.add(s.key); return n })} className={"flex items-start gap-4 border-b border-[#ECE8E2] py-4 text-left " + (off ? "opacity-35" : "")}>
                  <span className={"mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] " + (off ? "border border-[#CFCBC3]" : "bg-lxink text-white")}>{off ? "" : "✓"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-4"><span className="font-lux text-[21px] text-lxink">{s.name}</span><span className="shrink-0 text-[14px] text-lxink">{usd(s.price_cents)}</span></span>
                    <span className="block text-[12.5px] text-lxsoft">{time(s.minutes)}</span>
                    {s.description && <span className="mt-1 line-clamp-2 whitespace-pre-line text-[13px] leading-snug text-lxsoft">{s.description}</span>}
                  </span>
                </button>) })}
            </div>
          </div>
        ))}
        <div className={box + " grid gap-5"}>
          <label className="flex flex-wrap items-center gap-3 text-[15px] text-lxink">Deposit to book each one
            <input value={deposit} onChange={(e) => setDeposit(e.target.value)} inputMode="decimal" placeholder="$0" className="w-24 border-0 border-b border-[#CFCBC3] bg-transparent py-1 text-center text-[15px] text-lxink outline-none" />
            <span className="text-[13px] text-lxsoft">Leave it at $0 if clients pay at the visit.</span></label>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" disabled={busy || !chosen} onClick={go} className="rounded-full bg-lxink px-7 py-3.5 text-[14px] text-white disabled:opacity-50">{busy ? "Bringing them over…" : `Bring ${chosen} service${chosen === 1 ? "" : "s"} over`}</button>
            <span className="text-[13px] text-lxsoft">Tap a service to leave it behind.</span>
          </div>
          {err && <p className="text-[14px] text-[#A6452F]">{err}</p>}
        </div>
      </>}
    </div>
  )
}
