"use client"

// Design Studio's editor: the store page itself, edited in place. Click words to type, tap a photo to change it,
// and use the bar on each section to move, hide or remove it.
import { useEffect, useRef, useState } from "react"
import StudioView, { type StudioProduct } from "@/app/studio/page-view"
import { SECTIONS, VIBES, newSection, type Studio, type SectionType } from "@/lib/studio"
import { saveStudio, uploadStudioPhoto } from "./actions"

type Props = { initial: Studio; live: boolean; slug: string; name: string; logo: string | null; products: StudioProduct[] }

export default function StudioEditor({ initial, live: wasLive, slug, name, logo, products }: Props) {
  const [studio, setStudio] = useState(initial)
  const [live, setLive] = useState(wasLive)
  const [state, setState] = useState<"saved" | "changed" | "saving" | "error">("saved")
  const [msg, setMsg] = useState("")
  const [adding, setAdding] = useState(false)
  // See and edit the page as it looks on a computer or on a phone. It's one page; the phone view follows the computer one.
  const [phone, setPhone] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const want = useRef<{ id: string; key: string } | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const [bars, setBars] = useState<{ id: string; top: number }[]>([])

  const change = (next: Studio) => { setStudio(next); setState("changed") }
  const set = (id: string, key: string, value: string) => change({ ...studio, sections: studio.sections.map((s) => (s.id === id ? { ...s, f: { ...s.f, [key]: value } } : s)) })
  const move = (id: string, by: number) => {
    const i = studio.sections.findIndex((s) => s.id === id), j = i + by
    if (i < 0 || j < 0 || j >= studio.sections.length) return
    const next = [...studio.sections];[next[i], next[j]] = [next[j], next[i]]
    change({ ...studio, sections: next })
  }
  const toggle = (id: string) => change({ ...studio, sections: studio.sections.map((s) => (s.id === id ? { ...s, hidden: !s.hidden } : s)) })
  const remove = (id: string) => { if (confirm("Remove this section?")) change({ ...studio, sections: studio.sections.filter((s) => s.id !== id) }) }
  const add = (type: SectionType) => { change({ ...studio, sections: [...studio.sections, newSection(type, name)] }); setAdding(false) }

  // Keep each section's little bar beside it as the page changes size.
  useEffect(() => {
    const place = () => {
      const root = frame.current
      if (!root) return
      const base = root.getBoundingClientRect().top
      setBars([...root.querySelectorAll<HTMLElement>("[data-section]")].map((el) => ({ id: el.dataset.section!, top: el.getBoundingClientRect().top - base })))
    }
    place()
    const ro = new ResizeObserver(place)
    if (frame.current) ro.observe(frame.current)
    return () => ro.disconnect()
  }, [studio])

  // Leaving with unsaved changes asks first.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (state === "changed") e.preventDefault() }
    addEventListener("beforeunload", warn)
    return () => removeEventListener("beforeunload", warn)
  }, [state])

  async function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    const at = want.current
    e.target.value = ""
    if (!f || !at) return
    setMsg("Adding your photo…")
    const fd = new FormData()
    fd.set("file", f)
    const r = await uploadStudioPhoto(fd)
    if (r.url) { set(at.id, at.key, r.url); setMsg("") } else setMsg(r.error ?? "That photo didn't upload.")
  }

  async function save(goLive = live) {
    setState("saving")
    const r = await saveStudio(JSON.stringify(studio), goLive)
    if (r.ok) { setState("saved"); setLive(goLive); setMsg("") } else { setState("error"); setMsg(r.error ?? "That didn't save.") }
  }

  const label = (type: SectionType) => SECTIONS[type].label
  return (
    <div className="sd">
      <div className="sd-bar">
        <a href="/shop/manage/page" className="sd-back">&larr; Design</a>
        <div className="sd-vibes" role="radiogroup" aria-label="Your vibe">
          {VIBES.map((v) => (
            <button key={v.key} type="button" role="radio" aria-checked={studio.vibe === v.key} title={v.line} className={studio.vibe === v.key ? "on" : ""} onClick={() => change({ ...studio, vibe: v.key })}>{v.label}</button>
          ))}
        </div>
        <div className="sd-vibes" role="radiogroup" aria-label="Screen">
          <button type="button" role="radio" aria-checked={!phone} className={!phone ? "on" : ""} onClick={() => setPhone(false)}>Computer</button>
          <button type="button" role="radio" aria-checked={phone} className={phone ? "on" : ""} onClick={() => setPhone(true)}>Phone</button>
        </div>
        <div className="sd-acts">
          <span className="sd-state">{msg || (state === "saving" ? "Saving…" : state === "changed" ? "Not saved yet" : state === "error" ? "Didn't save" : live ? "Saved · Live on your store" : "Saved · Not live yet")}</span>
          <a className="sd-ghost" href={`/store/${slug}`} target="_blank" rel="noreferrer">See my store</a>
          <button type="button" className="sd-ghost" onClick={() => save(!live)} disabled={state === "saving"}>{live ? "Take it off my store" : "Make it my store's page"}</button>
          <button type="button" className="sd-save" onClick={() => save()} disabled={state === "saving" || state === "saved"}>{state === "saved" ? "Saved ✓" : "Save"}</button>
        </div>
      </div>
      <p className="sd-help">Click any words to change them. Tap a photo to swap it. Use the bar beside each part to move, hide or remove it.</p>

      <div className={`sd-page${phone ? " phone" : ""}`} ref={frame}>
        <StudioView studio={studio} slug={slug} name={name} logo={logo} products={products} edit={{ set, photo: (id, key) => { want.current = { id, key }; file.current?.click() } }} />
        {bars.map((b, i) => {
          const s = studio.sections.find((x) => x.id === b.id)
          if (!s) return null
          return (
            <div key={b.id} className="sd-sec" style={{ top: b.top + 12 }}>
              <span>{label(s.type)}{s.hidden ? " · hidden" : ""}</span>
              <button type="button" onClick={() => move(b.id, -1)} disabled={i === 0} aria-label="Move up">↑</button>
              <button type="button" onClick={() => move(b.id, 1)} disabled={i === bars.length - 1} aria-label="Move down">↓</button>
              <button type="button" onClick={() => toggle(b.id)}>{s.hidden ? "Show" : "Hide"}</button>
              <button type="button" onClick={() => remove(b.id)} aria-label="Remove">✕</button>
            </div>
          )
        })}
      </div>

      <div className="sd-add">
        {adding ? (
          <div className="sd-add-list">{(Object.keys(SECTIONS) as SectionType[]).map((t) => <button key={t} type="button" onClick={() => add(t)}>{label(t)}</button>)}<button type="button" className="sd-x" onClick={() => setAdding(false)}>Cancel</button></div>
        ) : (
          <button type="button" className="sd-ghost" onClick={() => setAdding(true)}>+ Add a section</button>
        )}
      </div>
      <input ref={file} type="file" accept="image/*" hidden onChange={pickPhoto} />
      <style>{CSS}</style>
    </div>
  )
}

const CSS = `
.sd{font-family:Jost,system-ui,sans-serif;color:#22201D}
.sd-bar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:20px;flex-wrap:wrap;background:#FBFAF8;border-bottom:1px solid #E3DFD9;padding:14px 20px}
.sd-back{font-size:13px;color:#8B867E;text-decoration:none}
.sd-vibes{display:flex;gap:4px;background:#F0EDE8;border-radius:999px;padding:4px}
.sd-vibes button{border:0;background:none;border-radius:999px;padding:8px 16px;font:inherit;font-size:13px;color:#5D5953;cursor:pointer}
.sd-vibes button.on{background:#22201D;color:#fff}
.sd-acts{margin-left:auto;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.sd-state{font-size:12.5px;color:#8B867E;margin-right:6px}
.sd-ghost{border:1px solid #D9D4CC;background:#fff;color:#22201D;border-radius:999px;padding:9px 16px;font:inherit;font-size:13px;cursor:pointer;text-decoration:none}
.sd-save{border:0;background:#22201D;color:#fff;border-radius:999px;padding:10px 22px;font:inherit;font-size:13px;cursor:pointer}
.sd-save:disabled{background:#CFCAC2;cursor:default}
.sd-help{font-size:13px;color:#8B867E;margin:14px 20px}
.sd-page{position:relative;margin:0 20px;border:1px solid #E3DFD9;overflow:hidden;transition:max-width .3s}
.sd-page.phone{max-width:390px;margin:0 auto;border-radius:28px}
.sd-page.phone .sd-sec span{display:none}
.sd-sec{position:absolute;right:12px;z-index:20;display:flex;align-items:center;gap:2px;background:rgba(255,255,255,.95);border:1px solid #E3DFD9;border-radius:999px;padding:4px 6px 4px 14px;font-size:12px;color:#5D5953;box-shadow:0 2px 10px rgba(0,0,0,.06)}
.sd-sec span{margin-right:6px}
.sd-sec button{border:0;background:none;width:30px;height:28px;border-radius:999px;cursor:pointer;font:inherit;font-size:12px;color:#22201D}
.sd-sec button:hover:not(:disabled){background:#F0EDE8}
.sd-sec button:disabled{opacity:.3;cursor:default}
.sd-add{margin:20px;display:flex;justify-content:center}
.sd-add-list{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.sd-add-list button{border:1px solid #D9D4CC;background:#fff;border-radius:999px;padding:9px 16px;font:inherit;font-size:13px;cursor:pointer}
.sd-add-list .sd-x{border-color:transparent;color:#8B867E}
`
