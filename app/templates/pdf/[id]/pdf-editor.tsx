"use client"
// Place the blanks on the agent's own PDF. Click the page to add one, drag to move,
// pull the corner to resize. "Find blanks for me" picks up wording like "(client's name)".
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { PDF_AUTO, PDF_SIGN, guessKey, isCustom, isSignKey, labelFor, type PdfField } from "@/lib/pdf-fields"
import { savePdfFields, deletePdfTemplate, setPdfKind } from "../../pdf-actions"

type PageInfo = { w: number; h: number; url: string }
type PdfJs = typeof import("pdfjs-dist")
const VIEW_W = 720
// Wording printed on forms, and the blank that goes after it. true = the label is a whole cell.
const LABELS: [string, string, boolean][] = [
  ["formal purchase offer -", "date", false],
  ["date:", "date", false],
  ["dear", "listing_agent", false],
  ["re:", "property_address", false],
  ["located at", "property_address", false],
  ["my client,", "client_name", false],
  ["informed that the", "client_name", false],
  ["following offer of", "offer_amount", false],
  ["purchase price:", "offer_amount", false],
  ["down payment:", "down_payment", false],
  ["deposit:", "deposit", false],
  ["commission of", "commission", false],
  ["current address", "client_address", true],
  ["name", "client_name", true],
  ["amount of financing", "financing_amount", true],
  ["mortgage company", "lender", true],
  ["total annual compensation", "annual_income", true],
  ["length of employment", "employment_length", true],
  ["estimated net worth", "net_worth", true],
  ["liquid assets", "liquid_assets", true],
  ["attorney name", "attorney_name", true],
  ["attorney email address", "attorney_email", true],
  ["attorney phone number", "attorney_phone", true],
]
const uid = () => Math.random().toString(36).slice(2, 10)

export default function PdfEditor({ id, title, url, initial, kind: kind0 = "offer", assistantName = "Diana" }: { id: string; title: string; url: string; initial: PdfField[]; kind?: "offer" | "agreement"; assistantName?: string }) {
  const [kind, setKind] = useState<"offer" | "agreement">(kind0)
  const [kindErr, setKindErr] = useState("")
  const router = useRouter()
  const [pages, setPages] = useState<PageInfo[]>([])
  // Blanks placed but not saved yet come back after a refresh.
  const draftKey = `mb-pdf-fields:${id}`
  const [fields, setFields] = useState<PdfField[]>(initial)
  useEffect(() => {
    try {
      const d = localStorage.getItem(draftKey)
      if (d) setFields(JSON.parse(d) as PdfField[])
    } catch {}
  }, [draftKey])
  useEffect(() => {
    try {
      localStorage.setItem(draftKey, JSON.stringify(fields))
    } catch {}
  }, [draftKey, fields])
  const [sel, setSel] = useState<string | null>(null)
  const [state, setState] = useState<"loading" | "ready" | "error">("loading")
  const [saved, setSaved] = useState<"" | "saving" | "saved" | "error">("")
  const [found, setFound] = useState<string>("")
  const doc = useRef<import("pdfjs-dist").PDFDocumentProxy | null>(null)
  const drag = useRef<{ id: string; mode: "move" | "size"; sx: number; sy: number; f: PdfField; pw: number; ph: number } | null>(null)

  useEffect(() => {
    let off = false
    ;(async () => {
      try {
        const pdfjs: PdfJs = await import("pdfjs-dist")
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString()
        const d = await pdfjs.getDocument(url).promise
        doc.current = d
        const out: PageInfo[] = []
        for (let i = 1; i <= Math.min(d.numPages, 20); i++) {
          const p = await d.getPage(i)
          const base = p.getViewport({ scale: 1 })
          const vp = p.getViewport({ scale: (VIEW_W / base.width) * 2 })
          const c = document.createElement("canvas")
          c.width = vp.width
          c.height = vp.height
          await p.render({ canvas: c, canvasContext: c.getContext("2d")!, viewport: vp }).promise
          out.push({ w: base.width, h: base.height, url: c.toDataURL("image/png") })
        }
        if (!off) {
          setPages(out)
          setState("ready")
        }
      } catch {
        if (!off) setState("error")
      }
    })()
    return () => {
      off = true
    }
  }, [url])

  async function findBlanks() {
    const d = doc.current
    if (!d) return
    const add: PdfField[] = []
    for (let i = 0; i < pages.length; i++) {
      const p = await d.getPage(i + 1)
      const { w: W, h: H } = pages[i]
      const tc = await p.getTextContent()
      for (const it of tc.items) {
        if (!("str" in it) || !it.str) continue
        const str = it.str
        const fs = Math.hypot(it.transform[2], it.transform[3]) || it.height || 11
        const charW = it.width / Math.max(1, str.length)
        for (const m of str.matchAll(/\(([^()]{2,40})\)/g)) {
          const x = it.transform[4] + (m.index ?? 0) * charW
          const w = m[0].length * charW
          const top = H - (it.transform[5] + fs * 0.95)
          const nf: PdfField = {
            id: uid(),
            key: guessKey(m[1]),
            label: "",
            page: i,
            x: x / W,
            y: top / H,
            w: Math.max(w, fs * 6) / W,
            h: (fs * 1.25) / H,
            size: Math.round(Math.min(14, Math.max(8, fs))),
            cover: true,
          }
          nf.label = labelFor(nf.key)
          const dup = fields.concat(add).some((f) => f.page === i && Math.abs(f.x - nf.x) < 0.01 && Math.abs(f.y - nf.y) < 0.01)
          if (!dup) add.push(nf)
        }
      }
    }
    // Labels printed on the form, like "Date:", "Dear" or "Liquid Assets": the blank goes right after.
    for (let i = 0; i < pages.length; i++) {
      const p = await d.getPage(i + 1)
      const { w: W, h: H } = pages[i]
      const tc = await p.getTextContent()
      const items = tc.items.filter((it): it is Extract<typeof it, { str: string }> => "str" in it && !!it.str.trim())
      const hits: { key: string; x: number; top: number; fs: number; left: number }[] = []
      for (const it of items) {
        const str = it.str
        const fs = Math.hypot(it.transform[2], it.transform[3]) || it.height || 11
        const charW = it.width / Math.max(1, str.length)
        const low = str.toLowerCase()
        for (const [phrase, key, whole] of LABELS) {
          const at = low.indexOf(phrase)
          if (at < 0) continue
          // Whole-cell labels ("Name") must be the entire text; phrases ("located at") can sit mid-line,
          // but only where the line ends there or a gap follows.
          const rest = low.slice(at + phrase.length)
          if (whole && (low.replace(/[:\s]+$/, "").trim() !== phrase.replace(/:$/, "") || it.transform[4] > W * 0.4)) continue
          // A phrase must end at a word break ("located at" then a space or the line's end).
          if (!whole && rest && !/^[\s:,]/.test(rest)) continue
          const end = it.transform[4] + (at + phrase.length) * charW
          hits.push({ key, x: end + fs * 0.6, top: H - (it.transform[5] + fs * 0.95), fs, left: it.transform[4] })
          break
        }
        // A YES or NO box for financing: mark the box just before the word.
        if (/^\s*(yes|no)\s*$/i.test(str)) {
          const yes = /yes/i.test(str)
          hits.push({ key: yes ? "financing_yes" : "financing_no", x: it.transform[4] - fs * 1.1, top: H - (it.transform[5] + fs * 0.95), fs, left: -1 })
        }
      }
      // Rows of a table (labels lined up on the left): their blanks line up in one column.
      const rows = hits.filter((h) => h.left >= 0)
      const byLeft = new Map<number, typeof rows>()
      for (const h of rows) {
        const k = Math.round(h.left / 4)
        byLeft.set(k, [...(byLeft.get(k) ?? []), h])
      }
      for (const group of byLeft.values()) {
        if (group.length < 3) continue
        const col = Math.max(...group.map((g) => g.x)) + 12
        for (const g of group) g.x = col
      }
      for (const h of hits) {
        const box = h.key === "financing_yes" || h.key === "financing_no"
        const nf: PdfField = {
          id: uid(),
          key: h.key,
          label: labelFor(h.key),
          page: i,
          x: Math.max(0, h.x / W),
          y: Math.max(0, h.top / H),
          w: box ? (h.fs * 1.1) / W : Math.min(0.32, Math.max(0.12, (W * 0.9 - h.x) / W)),
          h: (h.fs * 1.3) / H,
          size: Math.round(Math.min(13, Math.max(8, h.fs))),
          cover: h.key === "lender",
        }
        const dup = fields.concat(add).some((f) => f.page === i && (f.key === nf.key ? Math.abs(f.y - nf.y) < 0.02 : Math.abs(f.x - nf.x) < 0.01 && Math.abs(f.y - nf.y) < 0.01))
        if (!dup) add.push(nf)
      }
    }
    setFields((x) => [...x, ...add])
    setFound(add.length ? `Found ${add.length} blank${add.length === 1 ? "" : "s"}. Check each one, then add any that are missing.` : "I didn’t find any. Click the page to add blanks.")
  }

  function addAt(e: React.MouseEvent<HTMLDivElement>, page: number) {
    if (e.target !== e.currentTarget) return
    const r = e.currentTarget.getBoundingClientRect()
    const f: PdfField = {
      id: uid(),
      key: "custom:New blank",
      label: "New blank",
      page,
      x: (e.clientX - r.left) / r.width,
      y: (e.clientY - r.top) / r.height - 0.012,
      w: 0.16,
      h: 0.022,
      size: 11,
      cover: false,
    }
    setFields((x) => [...x, f])
    setSel(f.id)
  }

  function down(e: React.PointerEvent, f: PdfField, mode: "move" | "size") {
    e.stopPropagation()
    const box = (e.currentTarget as HTMLElement).closest("[data-page]") as HTMLElement
    const r = box.getBoundingClientRect()
    drag.current = { id: f.id, mode, sx: e.clientX, sy: e.clientY, f: { ...f }, pw: r.width, ph: r.height }
    setSel(f.id)
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  function move(e: React.PointerEvent) {
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.sx) / d.pw
    const dy = (e.clientY - d.sy) / d.ph
    setFields((xs) =>
      xs.map((f) =>
        f.id !== d.id
          ? f
          : d.mode === "move"
            ? { ...f, x: Math.min(1 - f.w, Math.max(0, d.f.x + dx)), y: Math.min(1 - f.h, Math.max(0, d.f.y + dy)) }
            : { ...f, w: Math.max(0.03, d.f.w + dx), h: Math.max(0.012, d.f.h + dy) },
      ),
    )
  }
  const up = () => (drag.current = null)
  const patch = (fid: string, p: Partial<PdfField>) => setFields((xs) => xs.map((f) => (f.id === fid ? { ...f, ...p } : f)))
  // Small, exact moves: arrows move the selected blank, Shift + arrows resize it.
  const nudge = (fid: string, dx: number, dy: number, resize = false) =>
    setFields((xs) =>
      xs.map((f) =>
        f.id !== fid
          ? f
          : resize
            ? { ...f, w: Math.min(1 - f.x, Math.max(0.03, f.w + dx)), h: Math.min(1 - f.y, Math.max(0.012, f.h + dy)) }
            : { ...f, x: Math.min(1 - f.w, Math.max(0, f.x + dx)), y: Math.min(1 - f.h, Math.max(0, f.y + dy)) },
      ),
    )
  useEffect(() => {
    if (!sel) return
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA") return
      const step = 0.003
      const m: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
      const d = m[e.key]
      if (!d) return
      e.preventDefault()
      nudge(sel, d[0], d[1], e.shiftKey)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [sel])

  async function save() {
    setSaved("saving")
    const r = await savePdfFields(id, fields).catch(() => ({ ok: false }))
    setSaved(r.ok ? "saved" : "error")
    if (r.ok)
      try {
        localStorage.removeItem(draftKey)
      } catch {}
  }

  const cur = fields.find((f) => f.id === sel) ?? null

  return (
    <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10">
      <Link href="/templates" className="text-sm text-lxink/50 hover:text-lxink">&larr; Templates</Link>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-semibold tracking-tight text-3xl">{title}</h1>
          <p className="mt-1 text-sm text-lxink/55">Place the blanks where {assistantName} should write. Your form keeps its logo and layout.</p>
          <div className="mt-3 flex items-center gap-2 text-sm">
            <span className="text-lxink/55">Use this form for</span>
            {(["offer", "agreement"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={async () => {
                  const prev = kind
                  setKind(k)
                  setKindErr("")
                  const r = await setPdfKind(id, k).catch(() => ({ ok: false, error: "That didn’t save. Try again." }))
                  if (!r.ok) {
                    setKind(prev)
                    setKindErr(r.error || "That didn’t save. Try again.")
                  }
                }}
                className={`rounded-full border px-3 py-1 ${kind === k ? "border-lxink bg-lxink text-lxbg" : "border-lxink/15 text-lxink/70 hover:bg-lxink/5"}`}
              >
                {k === "offer" ? "Offers" : "Client agreements"}
              </button>
            ))}
          </div>
          {kindErr && <p className="mt-2 text-sm text-red-700">{kindErr}</p>}
          {kind === "agreement" && <p className="mt-2 text-sm text-lxink/55">Mark where each signature and date goes. Clients sign this exact form.</p>}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={findBlanks} disabled={state !== "ready"} className="rounded-lg border border-lxink/15 bg-white px-4 py-2.5 text-sm font-medium hover:bg-lxink/5 disabled:opacity-50">
            Find blanks for me
          </button>
          <button type="button" onClick={save} className="rounded-lg bg-lxink px-5 py-2.5 text-sm font-medium text-lxbg hover:opacity-90">
            {saved === "saving" ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
      {found && <p className="mt-3 text-sm text-lxgolddeep">{found}</p>}
      {saved === "saved" && <p className="mt-3 text-sm text-green-700">{kind === "agreement" ? `Saved. ${assistantName} uses this form for your client agreements.` : "Saved. Pick this form when you send an offer."}</p>}
      {saved === "error" && <p className="mt-3 text-sm text-red-700">That didn’t save. Refresh the page and press Save again; your blanks come back.</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-6" onPointerMove={move} onPointerUp={up}>
          {state === "loading" && <p className="text-sm text-lxink/50">Opening your form…</p>}
          {state === "error" && <p className="text-sm text-red-700">Couldn’t open this PDF. Try uploading it again.</p>}
          {pages.map((p, i) => (
            <div
              key={i}
              data-page={i}
              onClick={(e) => addAt(e, i)}
              className="relative mx-auto w-full max-w-[720px] cursor-crosshair overflow-hidden rounded-lg border border-lxink/10 bg-white shadow-sm"
              style={{ aspectRatio: `${p.w} / ${p.h}`, backgroundImage: `url(${p.url})`, backgroundSize: "100% 100%" }}
            >
              {fields
                .filter((f) => f.page === i)
                .map((f) => (
                  <div
                    key={f.id}
                    onPointerDown={(e) => down(e, f, "move")}
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute flex cursor-move touch-none select-none items-center overflow-visible rounded-[3px] border px-1 text-[10px] leading-none ${
                      sel === f.id ? "border-lxgold bg-white/90 text-lxgolddeep" : isSignKey(f.key) ? "border-sky-400 bg-sky-50/85 text-sky-800" : isCustom(f.key) ? "border-amber-400 bg-amber-50/85 text-amber-800" : "border-emerald-400 bg-emerald-50/85 text-emerald-800"
                    }`}
                    style={{ left: `${f.x * 100}%`, top: `${f.y * 100}%`, width: `${f.w * 100}%`, height: `${f.h * 100}%` }}
                    title={f.label}
                  >
                    <span className="pointer-events-none truncate">{f.label}</span>
                    {/* Pull this corner to make the blank wider, narrower, taller or shorter. */}
                    <span
                      onPointerDown={(e) => down(e, f, "size")}
                      title="Drag to resize"
                      className="absolute -bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-full border-2 border-white bg-lxink shadow"
                    />
                  </div>
                ))}
            </div>
          ))}
        </div>

        <aside className="lg:sticky lg:top-6 h-fit rounded-2xl border border-lxink/10 bg-card p-5">
          {cur ? (
            <div className="space-y-4">
              <p className="font-semibold">This blank</p>
              <label className="block text-sm">
                <span className="text-lxink/60">What goes here</span>
                <select
                  value={isCustom(cur.key) ? "custom" : cur.key}
                  onChange={(e) => {
                    const k = e.target.value === "custom" ? `custom:${isCustom(cur.key) ? cur.label : "New blank"}` : e.target.value
                    patch(cur.id, { key: k, label: labelFor(k) })
                  }}
                  className="mt-1 w-full rounded-lg border border-lxink/15 bg-white px-3 py-2"
                >
                  <optgroup label="Filled in for you">
                    {PDF_AUTO.map((a) => (
                      <option key={a.key} value={a.key}>{a.label}</option>
                    ))}
                  </optgroup>
                  {kind === "agreement" && (
                    <optgroup label="Signed by each person">
                      {PDF_SIGN.map((a) => (
                        <option key={a.key} value={a.key}>{a.label}</option>
                      ))}
                    </optgroup>
                  )}
                  <option value="custom">Something else (you fill it in)</option>
                </select>
              </label>
              {isCustom(cur.key) && (
                <label className="block text-sm">
                  <span className="text-lxink/60">Name it</span>
                  <input
                    value={cur.label}
                    onChange={(e) => patch(cur.id, { label: e.target.value.slice(0, 60), key: `custom:${e.target.value.slice(0, 60)}` })}
                    className="mt-1 w-full rounded-lg border border-lxink/15 bg-white px-3 py-2"
                  />
                </label>
              )}
              <div className="text-sm">
                <span className="text-lxink/60">Width</span>
                <input type="range" min={3} max={90} step={0.5} value={Math.round(cur.w * 1000) / 10} onChange={(e) => patch(cur.id, { w: Math.min(1 - cur.x, Number(e.target.value) / 100) })} className="mt-1 w-full accent-[#16151a]" aria-label="Width" />
                <span className="mt-2 block text-lxink/60">Height</span>
                <input type="range" min={1.2} max={12} step={0.1} value={Math.round(cur.h * 1000) / 10} onChange={(e) => patch(cur.id, { h: Math.min(1 - cur.y, Number(e.target.value) / 100) })} className="mt-1 w-full accent-[#16151a]" aria-label="Height" />
              </div>
              <div className="text-sm">
                <span className="text-lxink/60">Move it</span>
                <div className="mt-1 grid w-28 grid-cols-3 gap-1">
                  <span />
                  <button type="button" onClick={() => nudge(cur.id, 0, -0.003)} className="rounded border border-lxink/15 py-1" aria-label="Move up">&uarr;</button>
                  <span />
                  <button type="button" onClick={() => nudge(cur.id, -0.003, 0)} className="rounded border border-lxink/15 py-1" aria-label="Move left">&larr;</button>
                  <button type="button" onClick={() => nudge(cur.id, 0, 0.003)} className="rounded border border-lxink/15 py-1" aria-label="Move down">&darr;</button>
                  <button type="button" onClick={() => nudge(cur.id, 0.003, 0)} className="rounded border border-lxink/15 py-1" aria-label="Move right">&rarr;</button>
                </div>
                <p className="mt-1 text-xs text-lxink/45">Or drag it on the form. Arrow keys move it; Shift + arrows resize it.</p>
              </div>
              <label className="block text-sm">
                <span className="text-lxink/60">Text size</span>
                <input type="number" min={6} max={24} value={cur.size} onChange={(e) => patch(cur.id, { size: Number(e.target.value) || 11 })} className="mt-1 w-24 rounded-lg border border-lxink/15 bg-white px-3 py-2" />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={cur.cover} onChange={(e) => patch(cur.id, { cover: e.target.checked })} />
                <span>White out what’s printed here</span>
              </label>
              <div className="flex gap-2">
                <button type="button" onClick={() => setSel(null)} className="flex-1 rounded-lg border border-lxink/15 px-3 py-2 text-sm">Done</button>
                <button
                  type="button"
                  onClick={() => {
                    setFields((xs) => xs.filter((f) => f.id !== cur.id))
                    setSel(null)
                  }}
                  className="flex-1 rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50"
                >
                  Remove
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-sm text-lxink/65">
              <p className="font-semibold text-lxink">How it works</p>
              <p>Click anywhere on the form to add a blank, drag it into place, and pull the round corner to fit the line. Select a blank to fine-tune its size and spot here.</p>
              <p><span className="rounded bg-emerald-50 px-1 text-emerald-800">Green</span> blanks fill in on their own. <span className="rounded bg-amber-50 px-1 text-amber-800">Amber</span> ones you type when you send.{kind === "agreement" && <> <span className="rounded bg-sky-50 px-1 text-sky-800">Blue</span> ones are signatures and dates, written in as each person signs.</>}</p>
              <p className="pt-2 text-lxink/45">{fields.length} blank{fields.length === 1 ? "" : "s"} on this form.</p>
              <form
                action={async () => {
                  if (!confirm("Delete this form?")) return
                  await deletePdfTemplate(id)
                  router.push("/templates")
                }}
              >
                <button className="pt-4 text-xs text-red-700 underline underline-offset-2">Delete this form</button>
              </form>
            </div>
          )}
        </aside>
      </div>
    </main>
  )
}
