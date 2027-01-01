"use client"
// Bringing a store over, right inside the welcome questions: the steps for their platform, then the file
// or link goes in here and everything comes across. They never leave for the back office mid-setup.
import { useState } from "react"
import { readProducts } from "@/lib/importer"
import { importProducts } from "../manage/products/import/actions"
import { readLink, importServices } from "../manage/services/import/actions"

const STEPS: Record<string, string[]> = {
  Shopify: [
    "In your Shopify admin, open Products.",
    "Tap Export, choose All products and CSV for Excel, then Export.",
    "Shopify emails you the file. Drop it here.",
  ],
  Wix: [
    "In your Wix dashboard, open Store Products.",
    "Tap More Actions, then Export, and save the file.",
    "Drop the file here.",
  ],
  Acuity: [
    "Open the booking page your clients use.",
    "Copy the link from the top of your browser.",
    "Paste it here.",
  ],
}

export default function BringOver({ from, onDone, onHelp }: { from: string; onDone: (note: string) => void; onHelp: () => void }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [link, setLink] = useState("")
  const [done, setDone] = useState("")
  const steps = STEPS[from]

  async function file(f: File | undefined) {
    if (!f) return
    setErr(""); setBusy(true)
    try {
      const r = readProducts(await f.text())
      if (!r.items.length) { setErr("We couldn't find any products in that file. Make sure it's the products export, a .csv file."); return }
      let saved = 0
      for (let i = 0; i < r.items.length; i += 10) saved += (await importProducts(r.items.slice(i, i + 10), { physical: true, count: 10, hidden: false })).saved
      setDone(`${saved} product${saved === 1 ? "" : "s"} came over, with their photos and prices.`)
    } catch { setErr("Something stopped partway. Try the file again.") } finally { setBusy(false) }
  }

  async function services() {
    setErr(""); setBusy(true)
    try {
      const r = await readLink(link.trim())
      if (r.error || !r.items) { setErr(r.error ?? "That link didn't work. Check it and try again."); return }
      const { saved } = await importServices(r.items, 0)
      setDone(`${saved} service${saved === 1 ? "" : "s"} came over, with their prices and times.`)
    } catch { setErr("Something went wrong. Try again in a moment.") } finally { setBusy(false) }
  }

  if (done) return (
    <div className="wf-block">
      <p className="wf-good">&#10003; {done}</p>
      <div className="wf-row"><button type="button" className="wf-btn" onClick={() => onDone("done")}>Continue</button></div>
    </div>
  )

  if (!steps) return (
    <div className="wf-block">
      <p className="wf-sub">We&rsquo;ll bring it over with you. Tell us where your store lives, and we&rsquo;ll take it from there.</p>
      <div className="wf-row">
        <button type="button" className="wf-btn" onClick={() => { onHelp(); onDone("help") }}>Bring it over with us</button>
        <button type="button" className="wf-later" onClick={() => onDone("later")}>Do it later</button>
      </div>
    </div>
  )

  return (
    <div className="wf-block">
      <ol className="wf-steps">{steps.map((s, i) => <li key={i}><span>{i + 1}</span>{s}</li>)}</ol>
      {from === "Acuity" ? (
        <div className="wf-row">
          <input className="wf-in wf-in-sm" value={link} onChange={(e) => setLink(e.target.value)} placeholder="yourname.as.me" inputMode="url" />
          <button type="button" className="wf-btn" disabled={busy || !link.trim()} onClick={services}>{busy ? "Bringing it over…" : "Bring my services over"}</button>
        </div>
      ) : (
        <label className={"wf-drop" + (busy ? " busy" : "")}>
          <input type="file" accept=".csv,text/csv" onChange={(e) => file(e.target.files?.[0])} disabled={busy} />
          {busy ? "Bringing your products over…" : "Drop your file here, or tap to choose it"}
        </label>
      )}
      {err && <p className="wf-err" role="alert">{err}</p>}
      <div className="wf-row">
        <button type="button" className="wf-later" onClick={() => onDone("later")}>Do it later</button>
        <button type="button" className="wf-help" style={{ marginTop: 0 }} onClick={onHelp}>Need help bringing it over?</button>
      </div>
    </div>
  )
}
