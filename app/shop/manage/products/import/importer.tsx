"use client"
import { useState } from "react"
import Link from "next/link"
import { readProducts, type Incoming, type Platform } from "@/lib/importer"
import { importProducts } from "./actions"

const NAMES: Record<Platform, string> = { shopify: "Shopify", squarespace: "Squarespace", wix: "Wix", other: "your file" }
const HOW: [string, string][] = [
  ["Shopify", "In Shopify, go to Products, then Export. Pick \"All products\" and \"CSV for Excel, Numbers, or other spreadsheet programs\". Shopify emails you the file."],
  ["Squarespace", "In Squarespace, go to Commerce, then Inventory. Tap the three dots and choose \"Export all\". The file downloads straight away."],
  ["Wix", "In Wix, go to Store Products, then More Actions, then Export. Choose \"All products\". The file downloads straight away."],
]
const usd = (c: number) => `$${(c / 100).toFixed(c % 100 ? 2 : 0)}`

export default function Importer() {
  const [platform, setPlatform] = useState<Platform | null>(null)
  const [items, setItems] = useState<Incoming[]>([])
  const [skip, setSkip] = useState<Set<string>>(new Set())
  const [physical, setPhysical] = useState(true)
  const [count, setCount] = useState(10)
  const [hidden, setHidden] = useState(false)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<{ saved: number; photos: number } | null>(null)
  const [progress, setProgress] = useState(0)
  const [err, setErr] = useState("")

  async function read(f: File | undefined) {
    setErr(""); setDone(null)
    if (!f) return
    const r = readProducts(await f.text())
    if (!r.items.length) { setErr("We couldn't find any products in that file. Make sure it's the products export (a .csv file)."); setItems([]); return }
    setPlatform(r.platform); setItems(r.items); setSkip(new Set())
  }
  async function go() {
    const pick = items.filter((p) => !skip.has(p.key))
    setBusy(true); setProgress(0); setErr("")
    let saved = 0, photos = 0
    try {
      for (let i = 0; i < pick.length; i += 10) {
        const r = await importProducts(pick.slice(i, i + 10), { physical, count, hidden })
        saved += r.saved; photos += r.photos
        setProgress(Math.min(pick.length, i + 10) / pick.length)
      }
      setDone({ saved, photos })
    } catch { setErr(`Something stopped partway. ${saved} came over. Try again for the rest.`) }
    setBusy(false)
  }
  const chosen = items.length - skip.size
  const box = "border-t border-[#E3DFD9] pt-6"
  const lab = "text-[11px] uppercase tracking-[.2em] text-[#8a857d]"

  if (done) return (
    <div className={box}>
      <p className="m-0 font-lux text-[30px] text-lxink">{done.saved} products are in your shop.</p>
      <p className="mt-2 text-[15px] text-lxsoft">{done.photos} photos came with them.{done.photos < done.saved ? " Any product without a photo is ready for one." : ""}{hidden ? " They're hidden until you turn them on." : ""}</p>
      <Link href="/shop/manage/products" className="mt-6 inline-flex rounded-full bg-lxink px-6 py-3 text-[14px] text-white no-underline">See your products</Link>
    </div>
  )

  return (
    <div className="grid gap-10">
      {!items.length && <>
        <div className={box}>
          <p className="m-0 max-w-[640px] text-[16px] leading-relaxed text-lxink">Moving from Shopify, Squarespace or Wix? Download your products file there, then drop it here. Your names, prices, descriptions, photos, sizes and stock all come over. Nothing changes on your old shop.</p>
          <label className="mt-6 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[18px] border border-dashed border-[#CFCBC3] bg-[#FBFAF8] px-6 py-14 text-center hover:border-lxink">
            <span className="font-lux text-[26px] text-lxink">Choose your products file</span>
            <span className="text-[13.5px] text-lxsoft">A .csv file from Shopify, Squarespace or Wix</span>
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => read(e.target.files?.[0])} />
          </label>
          {err && <p className="mt-3 text-[14px] text-[#A6452F]">{err}</p>}
        </div>
        <div className={box}>
          <p className={lab}>Where to find the file</p>
          <div className="mt-4 grid gap-6 md:grid-cols-3">{HOW.map(([n, t]) => <div key={n}><p className="m-0 font-lux text-[22px] text-lxink">{n}</p><p className="mt-1 text-[14px] leading-relaxed text-lxsoft">{t}</p></div>)}</div>
        </div>
      </>}

      {items.length > 0 && <>
        <div className={box + " flex flex-wrap items-end justify-between gap-4"}>
          <div><p className={lab}>From {NAMES[platform ?? "other"]}</p><p className="m-0 mt-1 font-lux text-[30px] text-lxink">{items.length} products found</p></div>
          <button type="button" onClick={() => { setItems([]); setPlatform(null) }} className="text-[13.5px] text-lxsoft">Choose a different file</button>
        </div>
        <div className="grid gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((p) => { const off = skip.has(p.key); return (
            <button key={p.key} type="button" onClick={() => setSkip((s) => { const n = new Set(s); if (n.has(p.key)) n.delete(p.key); else n.add(p.key); return n })} className={"text-left " + (off ? "opacity-35" : "")}>
              <span className="relative block aspect-[4/5] overflow-hidden rounded-[14px] bg-[#EFEBE5]">{p.images[0] ? <img src={p.images[0]} alt="" loading="lazy" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-[12px] text-lxsoft">No photo</span>}
                <span className={"absolute right-2.5 top-2.5 grid h-6 w-6 place-items-center rounded-full text-[13px] " + (off ? "bg-white text-lxsoft" : "bg-lxink text-white")}>{off ? "" : "✓"}</span></span>
              <span className="mt-2 block truncate text-[14px] text-lxink">{p.title}</span>
              <span className="block text-[12.5px] text-lxsoft">{p.sale_cents ? <><s>{usd(p.price_cents)}</s> {usd(p.sale_cents)}</> : usd(p.price_cents)}{p.variants.length > 1 ? ` · ${p.variants.length} options` : ""}{p.stock != null ? ` · ${p.stock} in stock` : ""}</span>
            </button>) })}
        </div>
        <div className={box + " grid gap-5"}>
          <label className="flex items-center gap-3 text-[15px] text-lxink"><input type="checkbox" checked={physical} onChange={(e) => setPhysical(e.target.checked)} className="h-4 w-4 accent-[#1C1B1A]" />These are things I ship, so ask buyers for their address</label>
          {physical && <label className="flex flex-wrap items-center gap-3 text-[14px] text-lxsoft">If my old shop didn&rsquo;t count one, start it at<input type="number" min={0} value={count} onChange={(e) => setCount(Math.max(0, parseInt(e.target.value) || 0))} className="w-20 border-0 border-b border-[#CFCBC3] bg-transparent py-1 text-center text-[15px] text-lxink outline-none" />in stock</label>}
          <label className="flex items-center gap-3 text-[15px] text-lxink"><input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} className="h-4 w-4 accent-[#1C1B1A]" />Keep them hidden until I&rsquo;ve looked them over</label>
          <div className="flex flex-wrap items-center gap-5">
            <button type="button" disabled={busy || !chosen} onClick={go} className="rounded-full bg-lxink px-7 py-3.5 text-[14px] text-white disabled:opacity-50">{busy ? `Bringing them over… ${Math.round(progress * 100)}%` : `Bring ${chosen} product${chosen === 1 ? "" : "s"} over`}</button>
            <span className="text-[13px] text-lxsoft">Tap a product to leave it behind.</span>
          </div>
          {err && <p className="text-[14px] text-[#A6452F]">{err}</p>}
        </div>
      </>}
    </div>
  )
}
