"use client"

// Design Studio's editor: the store page itself, edited in place. Click words to type, tap a photo to change it,
// and use the bar on each section to move, hide or remove it.
import { useEffect, useRef, useState } from "react"
import StudioView, { type StudioProduct, type StudioService } from "@/app/studio/page-view"
import { SECTIONS, VIBES, LINKS, MOTIONS, VIEWS, cleanLink, cleanFoot, MENU_DEFAULT, HEAD_FONTS, BODY_FONTS, fontName, menuOf, newSection, type Studio, type SectionType, type Menu } from "@/lib/studio"
import { saveStudio, uploadStudioPhoto, studioVideoUrl } from "./actions"

type Props = { initial: Studio; live: boolean; slug: string; name: string; logo: string | null; products: StudioProduct[]; services: StudioService[]; parts: string[]; templates?: { id: string; name: string; kind: string; studio: Studio }[]; undoTo?: Studio | null; team?: { back: string; saveAction: (json: string, live: boolean) => Promise<{ ok: boolean; error?: string }>; uploadAction: (form: FormData) => Promise<{ url?: string; error?: string }>; videoAction: (filename: string, type: string) => Promise<{ url?: string; publicUrl?: string; error?: string }> } }
const SWATCH = ["#FFFFFF", "#F6F3EE", "#EFE6DA", "#E9D8CF", "#DCE3D3", "#8E6A58", "#22201D", "#141312"]

export default function StudioEditor({ initial, live: wasLive, slug, name: storeName, logo, products, services, parts, undoTo = null, team }: Props) {
  // The business name shows in the menu and footer; owners can change it right here.
  const name = storeName
  // The team edits templates with the same studio: saving goes to the template, "live" means it's in the owners' gallery.
  const doSave = team?.saveAction ?? saveStudio
  const doUpload = team?.uploadAction ?? uploadStudioPhoto
  const doVideo = team?.videoAction ?? studioVideoUrl
  const T = team ? { see: null, on: "Take out of the gallery", off: "Put in the gallery", live: "Saved · In the owners' gallery", not: "Saved · Hidden from owners", back: team.back, backLabel: "← Templates" } : { see: `/store/${slug}`, on: "Take it off my store", off: "Make it my store's page", live: "Saved · Live on your store", not: "Saved · Not live yet", back: "/shop/manage/page", backLabel: "← Design" }
  const [studio, setStudio] = useState(initial)
  const [live, setLive] = useState(wasLive)
  const [state, setState] = useState<"saved" | "changed" | "saving" | "error">(undoTo ? "changed" : "saved")
  const [msg, setMsg] = useState("")
  const [adding, setAdding] = useState(false)
  const [fonts, setFonts] = useState(false)
  // Opened from a template on the Design page: Undo brings her own page back. Nothing is saved until she saves.
  const [before, setBefore] = useState<Studio | null>(undoTo)
  // Load every font in the lists once, so each name shows in its own typeface.
  const preview = `https://fonts.googleapis.com/css2?${[...HEAD_FONTS, ...BODY_FONTS].map((n) => `family=${n.replace(/ /g, "+")}`).join("&")}&display=swap`
  const setFont = (k: "head" | "body", v: string | undefined) => change({ ...studio, fonts: { ...(studio.fonts ?? {}), [k]: v } })
  // See and edit the page as it looks on a computer or on a phone. It's one page; the phone view follows the computer one.
  const [phone, setPhone] = useState(false)
  // Preview: the page exactly as visitors get it, motion and all, without the editing tools.
  const [look, setLook] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const want = useRef<{ id: string; key: string } | null>(null)
  const frame = useRef<HTMLDivElement>(null)
  const [bars, setBars] = useState<{ id: string; top: number }[]>([])
  // The small floating bar that opens beside what she clicks: the menu's colours, or where a button goes.
  const [pop, setPop] = useState<{ kind: "menu" | "link" | "add" | "colour" | "motion" | "foot" | "ink" | "view"; id?: string; key?: string; top: number; left: number } | null>(null)
  const head = useRef<HTMLDivElement>(null)
  const [stick, setStick] = useState(0)
  useEffect(() => { const h = () => setStick(head.current?.offsetHeight ?? 0); h(); addEventListener("resize", h); return () => removeEventListener("resize", h) }, [])
  useEffect(() => { const close = (e: KeyboardEvent) => e.key === "Escape" && setPop(null); addEventListener("keydown", close); return () => removeEventListener("keydown", close) }, [])
  const place = (kind: "menu" | "link" | "add" | "colour" | "motion" | "foot" | "ink" | "view", at: DOMRect, id?: string, key?: string) => {
    const box = frame.current!.getBoundingClientRect()
    setPop({ kind, id, key, top: at.bottom - box.top + 10, left: Math.max(10, Math.min(at.left - box.left, box.width - 330)) })
  }
  const menu = menuOf(studio)
  const sec = (id?: string) => studio.sections.find((x) => x.id === id)
  // A new section colour brings every word in it along, so no line is left behind in an old colour it can't be read in.
  const plain = (f: Record<string, string>) => Object.fromEntries(Object.entries(f).filter(([k]) => !/_m?ink$/.test(k)))
  const setColour = (id: string, patch: Partial<{ bg: string; ink: string }> | null) => change({ ...studio, sections: studio.sections.map((x) => (x.id === id ? (patch ? { ...x, f: plain(x.f), c: { bg: x.c?.bg ?? menu.bg, ink: x.c?.ink ?? menu.ink, ...patch } } : { ...x, f: plain(x.f), c: undefined }) : x)) })
  const setMenu = (patch: Partial<Menu>) => change({ ...studio, menu: { ...menu, ...patch } })

  // Every change can be taken back (Undo) and brought back again (Redo). Quick changes in a row, like typing, count as one step.
  const past = useRef<Studio[]>([]), future = useRef<Studio[]>([]), lastAt = useRef(0)
  const [, setSteps] = useState(0)
  const change = (next: Studio) => {
    const now = Date.now()
    if (now - lastAt.current > 700) { past.current = [...past.current.slice(-79), studio]; future.current = [] }
    lastAt.current = now
    setStudio(next); setState("changed"); setSteps((n) => n + 1)
  }
  const undo = () => { const prev = past.current.pop(); if (!prev) return false; future.current.push(studio); lastAt.current = 0; setStudio(prev); setState("changed"); setPop(null); setSteps((n) => n + 1); return true }
  const redo = () => { const nx = future.current.pop(); if (!nx) return; past.current.push(studio); lastAt.current = 0; setStudio(nx); setState("changed"); setPop(null); setSteps((n) => n + 1) }
  const undoRef = useRef(undo), redoRef = useRef(redo)
  undoRef.current = undo; redoRef.current = redo
  useEffect(() => {
    // ⌘Z / Ctrl+Z to undo, ⇧⌘Z / Ctrl+Y to redo. While she's typing in words, the words undo on their own.
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return
      if (!(e.metaKey || e.ctrlKey)) return
      const k = e.key.toLowerCase()
      if (k === "z" && !e.shiftKey) { e.preventDefault(); undoRef.current() } else if ((k === "z" && e.shiftKey) || k === "y") { e.preventDefault(); redoRef.current() }
    }
    // The browser's back (the button, or a swipe) takes back the last change first, instead of leaving the page.
    history.pushState({ ...(history.state ?? {}), sd: 1 }, "")
    const back = () => { if (undoRef.current()) history.pushState({ ...(history.state ?? {}), sd: 1 }, ""); else history.back() }
    addEventListener("keydown", key); addEventListener("popstate", back)
    return () => { removeEventListener("keydown", key); removeEventListener("popstate", back) }
  }, [])
  const set = (id: string, key: string, value: string) => change({ ...studio, sections: studio.sections.map((s) => (s.id === id ? { ...s, f: { ...s.f, [key]: value } } : s)) })
  // A new photo in a spot that was removed brings the spot back.
  const setPhoto = (id: string, key: string, url: string) => change({ ...studio, sections: studio.sections.map((s) => (s.id === id ? { ...s, f: { ...s.f, [key]: url, [`${key}_off`]: "" } } : s)) })
  // On the phone view, word changes are saved for phones only, so the computer page stays as she left it.
  const setP = (id: string, key: string, value: string) => {
    if (!phone || /^photo\d?$|^link$|^view$|_pos$|_mpos$|_fx$|_m$|_mxy$|_mink$|_bg$/.test(key)) return set(id, key, value)
    set(id, /_xy$/.test(key) ? key.replace(/_xy$/, "_mxy") : /_ink$/.test(key) ? key.replace(/_ink$/, "_mink") : `${key}_m`, value)
  }
  const move = (id: string, by: number) => {
    const i = studio.sections.findIndex((s) => s.id === id), j = i + by
    if (i < 0 || j < 0 || j >= studio.sections.length) return
    const next = [...studio.sections];[next[i], next[j]] = [next[j], next[i]]
    change({ ...studio, sections: next })
  }
  // Drag a section by its handle to a new place on the page.
  const [drag, setDrag] = useState<{ id: string; y: number; to: number } | null>(null)
  const dropAt = (y: number) => {
    const els = [...(frame.current?.querySelectorAll<HTMLElement>("[data-section]") ?? [])]
    let to = els.length
    for (let i = 0; i < els.length; i++) { const r = els[i].getBoundingClientRect(); if (y < r.top + r.height / 2) { to = i; break } }
    return to
  }
  const dropLine = (to: number) => {
    const els = [...(frame.current?.querySelectorAll<HTMLElement>("[data-section]") ?? [])]
    const box = frame.current!.getBoundingClientRect()
    const el = els[Math.min(to, els.length - 1)]
    if (!el) return 0
    const r = el.getBoundingClientRect()
    return (to >= els.length ? r.bottom : r.top) - box.top
  }
  const finishDrag = () => {
    if (!drag) return
    const from = studio.sections.findIndex((x) => x.id === drag.id)
    let to = drag.to
    if (from >= 0 && to !== from && to !== from + 1) {
      const next = [...studio.sections]
      const [m] = next.splice(from, 1)
      if (to > from) to--
      next.splice(to, 0, m)
      change({ ...studio, sections: next })
    }
    setDrag(null)
  }
  const foot = studio.foot ?? {}
  const setFoot = (patch: Partial<NonNullable<Studio["foot"]>>) => change({ ...studio, foot: cleanFoot({ ...foot, ...patch }) })
  const toggle = (id: string) => change({ ...studio, sections: studio.sections.map((s) => (s.id === id ? (phone ? { ...s, mhidden: !s.mhidden } : { ...s, hidden: !s.hidden }) : s)) })
  const remove = (id: string) => { if (confirm("Remove this section?")) change({ ...studio, sections: studio.sections.filter((s) => s.id !== id) }) }
  const add = (type: SectionType) => { change({ ...studio, sections: [...studio.sections, newSection(type, name)] }); setAdding(false) }
  // Add right below the section she's on.
  const addAfter = (after: string, type: SectionType) => {
    const i = studio.sections.findIndex((s) => s.id === after)
    const next = [...studio.sections]
    next.splice(i + 1, 0, newSection(type, name))
    change({ ...studio, sections: next })
    setPop(null)
  }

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

  // Changes are kept on this computer as she works, so nothing is lost if the page closes before she saves.
  const draftKey = () => `mb-sd:${location.pathname}:${slug}`
  useEffect(() => {
    if (undoTo) return
    try {
      const d = JSON.parse(localStorage.getItem(draftKey()) ?? "null") as { at: number; studio: Studio } | null
      if (d && Date.now() - d.at < 14 * 864e5 && JSON.stringify(d.studio) !== JSON.stringify(initial)) { setStudio(d.studio); setState("changed"); setMsg("Your last changes are back. Save to keep them.") }
    } catch {}
  }, [])
  useEffect(() => {
    try { if (state === "changed") localStorage.setItem(draftKey(), JSON.stringify({ at: Date.now(), studio })); else if (state === "saved") localStorage.removeItem(draftKey()) } catch {}
  }, [studio, state])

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
    // A video plays on a loop with no sound to start; visitors can tap to hear it.
    if (f.type.startsWith("video/")) {
      if (f.size > 100 * 1024 * 1024) { setMsg("That video is too big. Please use one under 100 MB, ideally under 20 seconds."); return }
      setMsg("Adding your video… this can take a minute.")
      const u = await doVideo(f.name, f.type)
      if (!u.url || !u.publicUrl) { setMsg(u.error ?? "That video didn't upload."); return }
      const put = await fetch(u.url, { method: "PUT", headers: { "content-type": f.type }, body: f }).catch(() => null)
      if (!put?.ok) { setMsg("That video didn't upload. Please try again."); return }
      setPhoto(at.id, at.key, u.publicUrl); setMsg("")
      return
    }
    setMsg("Adding your photo…")
    const fd = new FormData()
    fd.set("file", f)
    const r = await doUpload(fd)
    if (r.url) { setPhoto(at.id, at.key, r.url); setMsg("") } else setMsg(r.error ?? "That photo didn't upload.")
  }

  async function save(goLive = live) {
    setState("saving")
    const r = await doSave(JSON.stringify(studio), goLive)
    if (r.ok) { setState("saved"); setLive(goLive); setMsg("") } else { setState("error"); setMsg(r.error ?? "That didn't save.") }
  }

  const label = (type: SectionType) => SECTIONS[type].label
  return (
    <div className="sd">
      <div className="sd-bar" ref={head}>
        <a href={T.back} className="sd-back">{T.backLabel}</a>
        {/* On a phone these tools sit in a bar stuck to the bottom of the screen, under her thumb. */}
        <div className="sd-tools">
        <div className="sd-vibes" role="radiogroup" aria-label="Your vibe">
          {VIBES.map((v) => (
            <button key={v.key} type="button" role="radio" aria-checked={studio.vibe === v.key} title={v.line} className={studio.vibe === v.key ? "on" : ""} onClick={() => change({ ...studio, vibe: v.key, menu: undefined })}>{v.label}</button>
          ))}
        </div>
        {before && <button type="button" className="sd-ghost" onClick={() => { change(before); setBefore(null) }}>Undo template</button>}
        <button type="button" className="sd-ghost" onClick={() => setFonts((v) => !v)}>Fonts &amp; shapes</button>
        <label className="sd-motion">Motion
          <select value={studio.motion ?? "slide"} onChange={(e) => change({ ...studio, motion: e.target.value as Studio["motion"] })}>{MOTIONS.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}</select>
        </label>
        <div className="sd-vibes" role="radiogroup" aria-label="Screen">
          <button type="button" role="radio" aria-checked={!phone} className={!phone ? "on" : ""} onClick={() => setPhone(false)}>Computer</button>
          <button type="button" role="radio" aria-checked={phone} className={phone ? "on" : ""} onClick={() => setPhone(true)}>Phone</button>
        </div>
        {T.see && <a className="sd-ghost sd-only-m" href={T.see} target="_blank" rel="noreferrer">See my store</a>}
        <button type="button" className="sd-ghost sd-only-m" onClick={() => save(!live)} disabled={state === "saving"}>{live ? T.on : T.off}</button>
        </div>
        <div className="sd-acts">
          <button type="button" className={"sd-ghost" + (look ? " sd-on" : "")} onClick={() => { setLook(!look); setPop(null) }}>{look ? "Back to editing" : "Preview"}</button>
          <button type="button" className="sd-ghost sd-undo" onClick={() => undo()} disabled={!past.current.length} title="Undo (⌘Z)" aria-label="Undo">↶</button>
          <button type="button" className="sd-ghost sd-undo" onClick={() => redo()} disabled={!future.current.length} title="Redo (⇧⌘Z)" aria-label="Redo">↷</button>
          <span className="sd-state">{msg || (state === "saving" ? "Saving…" : state === "changed" ? "Not saved yet" : state === "error" ? "Didn't save" : live ? T.live : T.not)}</span>
          {T.see && <a className="sd-ghost sd-no-m" href={T.see} target="_blank" rel="noreferrer">See my store</a>}
          <button type="button" className="sd-ghost sd-no-m" onClick={() => save(!live)} disabled={state === "saving"}>{live ? T.on : T.off}</button>
          <button type="button" className="sd-save" onClick={() => save()} disabled={state === "saving" || state === "saved"}>{state === "saved" ? "Saved ✓" : "Save"}</button>
        </div>
      </div>
      {fonts && (
        <div className="sd-fonts">
          <link rel="stylesheet" href={preview} />
          {(["head", "body"] as const).map((k) => {
            const list = k === "head" ? HEAD_FONTS : BODY_FONTS
            const cur = studio.fonts?.[k]
            return (
              <div key={k}>
                <p className="sd-pop-h">{k === "head" ? "Titles" : "Everything else"}</p>
                <div className="sd-font-list">
                  <button type="button" className={!cur ? "on" : ""} onClick={() => setFont(k, undefined)}>The vibe&rsquo;s own</button>
                  {list.map((f) => <button key={f} type="button" className={cur === f ? "on" : ""} style={{ fontFamily: `"${f}"` }} onClick={() => setFont(k, f)}>{f}</button>)}
                </div>
                <form className="sd-font-any" onSubmit={(e) => { e.preventDefault(); const v = fontName(new FormData(e.currentTarget).get("f")); if (v) setFont(k, v) }}>
                  <input name="f" placeholder="Any Google font, by name" defaultValue={cur && !list.includes(cur) ? cur : ""} /><button>Use it</button>
                </form>
              </div>
            )
          })}
          <div>
            <p className="sd-pop-h">Buttons</p>
            <div className="sd-font-list">{([["square", "Square"], ["soft", "Soft corners"], ["pill", "Round"]] as const).map(([k, l]) => <button key={k} type="button" className={(studio.shape?.btn ?? "square") === k ? "on" : ""} style={{ borderRadius: k === "square" ? 0 : k === "soft" ? 8 : 999 }} onClick={() => change({ ...studio, shape: { ...(studio.shape ?? {}), btn: k } })}>{l}</button>)}</div>
            <p className="sd-pop-h" style={{ marginTop: 16 }}>Photo corners</p>
            <div className="sd-font-list">{([["square", "Square"], ["soft", "Slightly curved"], ["round", "Rounder"]] as const).map(([k, l]) => <button key={k} type="button" className={(studio.shape?.img ?? "square") === k ? "on" : ""} style={{ borderRadius: k === "square" ? 0 : k === "soft" ? 8 : 16 }} onClick={() => change({ ...studio, shape: { ...(studio.shape ?? {}), img: k } })}>{l}</button>)}</div>
          </div>
          <button type="button" className="sd-x" onClick={() => setFonts(false)}>Done</button>
        </div>
      )}
      <p className="sd-help">{phone && <b>Phone view: what you change here is for phones only. Your computer page stays as it is. </b>}Click any words to change them; right-click them for their own colour. Tap a photo to swap it. Click the menu, or Colour on any section, to change colours. Use the bar beside each part to move, hide or remove it.</p>

      <div className={`sd-page${phone ? " phone" : ""}`} ref={frame} style={{ ["--ds-stick" as string]: `${stick}px` }} onClick={() => setPop(null)}>
        <StudioView key={look ? "look" : "edit"} studio={studio} slug={slug} name={name} logo={logo} products={products} services={services} parts={parts} edit={look ? undefined : { set: setP, photo: (id, key) => { want.current = { id, key }; file.current?.click() }, menu: (at) => place("menu", at), link: (id, at) => place("link", at, id), colours: (id, x, y) => place("colour", new DOMRect(x, y, 0, 0), id), ink: (id, key, x, y) => place("ink", new DOMRect(x, y, 0, 0), id, key), foot: (at) => place("foot", new DOMRect(at.left + 20, at.top - 300, 0, 0)), size: (id, h) => change({ ...studio, sections: studio.sections.map((x) => (x.id === id ? (phone ? { ...x, mh: h } : { ...x, h }) : x)) }), phone }} />
        {drag && <><div className="sd-drop" style={{ top: dropLine(drag.to) }} /><style>{`body{user-select:none;-webkit-user-select:none;cursor:grabbing}`}</style></>}
        {pop && (
          <div className="sd-pop" style={{ top: pop.top, left: pop.left }} onClick={(e) => e.stopPropagation()}>
            {pop.kind === "view" ? (() => {
              const x = sec(pop.id)
              const opts = x ? VIEWS[x.type] ?? [] : []
              const cur = x?.f.view ?? opts[0]?.[0]
              return (
                <>
                  <p className="sd-pop-h">Layout</p>
                  {opts.map(([k, l]) => <button key={k} type="button" className={"sd-opt" + (cur === k ? " on" : "")} onClick={() => { set(pop.id!, "view", k); setPop(null) }}>{l}</button>)}
                  {x?.type === "split" && <>
                    <p className="sd-pop-h" style={{ marginTop: 16 }}>On phones</p>
                    {([["", "Photo first"], ["words", "Words first"]] as const).map(([k, l]) => <button key={l} type="button" className={"sd-opt" + ((x.f.morder ?? "") === k ? " on" : "")} onClick={() => { set(pop.id!, "morder", k); setPop(null) }}>{l}</button>)}
                  </>}
                  {x?.type === "services" && new Set(services.map((v) => v.category)).size > 1 && (() => {
                    const off = (x.f.hide_groups ?? "").split("|").filter(Boolean)
                    return <>
                      <p className="sd-pop-h" style={{ marginTop: 16 }}>Groups in this section</p>
                      {[...new Set(services.map((v) => v.category))].map((c) => (
                        <label key={c} className="sd-tg"><input type="checkbox" checked={!off.includes(c)} onChange={(e) => set(pop.id!, "hide_groups", (e.target.checked ? off.filter((g) => g !== c) : [...off, c]).join("|"))} /><span>{c}</span></label>
                      ))}
                    </>
                  })()}
                </>
              )
            })() : pop.kind === "ink" ? (() => {
              const cur = sec(pop.id)?.f[`${pop.key}_${phone ? "mink" : "ink"}`]
              const isBtn = /^button\d?$/.test(pop.key ?? "")
              const fill = sec(pop.id)?.f[`${pop.key}_bg`]
              return (
                <>
                  {isBtn && <>
                    <p className="sd-pop-h">Button colour</p>
                    <div className="sd-sw">{["#FFFFFF", "#F3EFE8", "#B08F56", "#8E6A58", "#8B867E", "#5D5953", "#22201D", "#141312"].map((v) => <button key={v} type="button" aria-label={v} className={fill?.toLowerCase() === v.toLowerCase() ? "on" : ""} style={{ background: v }} onClick={() => setP(pop.id!, `${pop.key}_bg`, v)} />)}<label className="sd-sw-any" title="Any colour"><input type="color" value={fill ?? "#22201D"} onChange={(e) => setP(pop.id!, `${pop.key}_bg`, e.target.value)} />+</label><Dropper on={(v) => setP(pop.id!, `${pop.key}_bg`, v)} /></div>
                    {fill && <button type="button" className="sd-opt" style={{ marginTop: 8 }} onClick={() => setP(pop.id!, `${pop.key}_bg`, "")}>Usual button colour</button>}
                  </>}
                  <p className="sd-pop-h" style={isBtn ? { marginTop: 14 } : undefined}>{isBtn ? "Button words" : "These words"}</p>
                  <div className="sd-sw">{["#FFFFFF", "#F3EFE8", "#B08F56", "#8E6A58", "#8B867E", "#5D5953", "#22201D", "#141312"].map((v) => <button key={v} type="button" aria-label={v} className={cur?.toLowerCase() === v.toLowerCase() ? "on" : ""} style={{ background: v }} onClick={() => setP(pop.id!, `${pop.key}_ink`, v)} />)}<label className="sd-sw-any" title="Any colour"><input type="color" value={cur ?? "#22201D"} onChange={(e) => setP(pop.id!, `${pop.key}_ink`, e.target.value)} />+</label><Dropper on={(v) => setP(pop.id!, `${pop.key}_ink`, v)} /></div>
                  {cur && <button type="button" className="sd-opt" style={{ marginTop: 12 }} onClick={() => { setP(pop.id!, `${pop.key}_ink`, ""); setPop(null) }}>Same as the section</button>}
                  {(() => { const ak = `${pop.key}_${phone ? "mal" : "al"}`; const av = sec(pop.id)?.f[ak] || (phone ? sec(pop.id)?.f[`${pop.key}_al`] : "") || ""; return (<>
                    <p className="sd-pop-h" style={{ marginTop: 14 }}>Line up</p>
                    <div className="sd-align">{([["left", "Left"], ["center", "Centre"], ["right", "Right"]] as const).map(([v, l]) => <button key={v} type="button" className={av === v ? "on" : ""} onClick={() => set(pop.id!, ak, av === v ? "" : v)}>{l}</button>)}</div>
                  </>) })()}
                  {(() => { const fk = `${pop.key}_${phone ? "mfs" : "fs"}`; const fv = Number(sec(pop.id)?.f[fk] || (phone ? sec(pop.id)?.f[`${pop.key}_fs`] : "") || 100); return (<>
                    <p className="sd-pop-h" style={{ marginTop: 14 }}>Size</p>
                    <div className="sd-size"><span style={{ fontSize: 11 }}>A</span><input type="range" min={40} max={250} step={5} value={fv} aria-label="Size of these words" onChange={(e) => set(pop.id!, fk, e.currentTarget.value === "100" ? "" : e.currentTarget.value)} /><span style={{ fontSize: 17 }}>A</span><b>{fv}%</b></div>
                    {fv !== 100 && <button type="button" className="sd-opt" style={{ marginTop: 8 }} onClick={() => set(pop.id!, fk, "")}>Usual size</button>}
                  </>) })()}
                </>
              )
            })() : pop.kind === "foot" ? (
              <>
                <p className="sd-pop-h">Footer</p>
                <label className="sd-fl"><span>A line</span><input defaultValue={foot.line ?? ""} placeholder="Open Tuesday to Saturday, by appointment" onBlur={(e) => setFoot({ line: e.target.value })} /></label>
                <label className="sd-fl"><span>Instagram</span><input defaultValue={foot.ig ?? ""} placeholder="@yourname" onBlur={(e) => setFoot({ ig: e.target.value })} /></label>
                <label className="sd-fl"><span>Email</span><input type="email" defaultValue={foot.email ?? ""} onBlur={(e) => setFoot({ email: e.target.value })} /></label>
                <label className="sd-fl"><span>Phone</span><input defaultValue={foot.phone ?? ""} onBlur={(e) => setFoot({ phone: e.target.value })} /></label>
                <p className="sd-pop-l">Background</p>
                <div className="sd-sw">{SWATCH.map((v) => <button key={v} type="button" aria-label={v} className={foot.bg === v ? "on" : ""} style={{ background: v }} onClick={() => setFoot({ bg: v })} />)}<label className="sd-sw-any"><input type="color" value={foot.bg ?? "#F6F3EE"} onChange={(e) => setFoot({ bg: e.target.value })} />+</label></div>
                <p className="sd-pop-l">Words</p>
                <div className="sd-sw">{["#FFFFFF", "#F3EFE8", "#8B867E", "#22201D", "#141312"].map((v) => <button key={v} type="button" aria-label={v} className={foot.ink === v ? "on" : ""} style={{ background: v }} onClick={() => setFoot({ ink: v })} />)}<label className="sd-sw-any"><input type="color" value={foot.ink ?? "#22201D"} onChange={(e) => setFoot({ ink: e.target.value })} />+</label></div>
              </>
            ) : pop.kind === "motion" ? (
              <>
                <p className="sd-pop-h">How this section comes in</p>
                {[{ key: "", label: `Same as the page (${MOTIONS.find((m) => m.key === (studio.motion ?? "slide"))?.label})` }, ...MOTIONS].map((m) => (
                  <button key={m.key} type="button" className={"sd-opt" + ((sec(pop.id)?.m ?? "") === m.key ? " on" : "")} onClick={() => { change({ ...studio, sections: studio.sections.map((x) => (x.id === pop.id ? { ...x, m: (m.key || undefined) as Studio["motion"] } : x)) }); setPop(null) }}>{m.label}</button>
                ))}
              </>
            ) : pop.kind === "colour" ? (() => {
              const c = sec(pop.id)?.c
              return (
                <>
                  <p className="sd-pop-h">This section</p>
                  <p className="sd-pop-l">Background</p>
                  <div className="sd-sw">{SWATCH.map((v) => <button key={v} type="button" aria-label={v} className={c?.bg.toLowerCase() === v.toLowerCase() ? "on" : ""} style={{ background: v }} onClick={() => setColour(pop.id!, { bg: v })} />)}<label className="sd-sw-any" title="Any colour"><input type="color" value={c?.bg ?? menu.bg} onChange={(e) => setColour(pop.id!, { bg: e.target.value })} />+</label><Dropper on={(v) => setColour(pop.id!, { bg: v })} /></div>
                  <p className="sd-pop-l">Words</p>
                  <div className="sd-sw">{["#FFFFFF", "#F3EFE8", "#8B867E", "#8E6A58", "#22201D", "#141312"].map((v) => <button key={v} type="button" aria-label={v} className={c?.ink.toLowerCase() === v.toLowerCase() ? "on" : ""} style={{ background: v }} onClick={() => setColour(pop.id!, { ink: v })} />)}<label className="sd-sw-any" title="Any colour"><input type="color" value={c?.ink ?? menu.ink} onChange={(e) => setColour(pop.id!, { ink: e.target.value })} />+</label><Dropper on={(v) => setColour(pop.id!, { ink: v })} /></div>
                  {c && <button type="button" className="sd-opt" style={{ marginTop: 12 }} onClick={() => setColour(pop.id!, null)}>Back to the vibe&rsquo;s colours</button>}
                </>
              )
            })() : pop.kind === "add" ? (
              <>
                <p className="sd-pop-h">Add below this</p>
                {(Object.keys(SECTIONS) as SectionType[]).filter((t) => t !== "services" || parts.includes("booking")).filter((t) => t !== "products" || parts.includes("shop")).map((t) => <button key={t} type="button" className="sd-opt" onClick={() => addAfter(pop.id!, t)}>{label(t)}</button>)}
              </>
            ) : pop.kind === "menu" ? (
              <>
                <p className="sd-pop-h">Menu</p>
                <p className="sd-pop-l">Name on your site</p>
                <input className="sd-name" maxLength={60} placeholder={storeName} defaultValue={menu.title ?? ""} aria-label="Name on your site"
                  onBlur={(e) => { const v = e.currentTarget.value.trim(); if (v !== (menu.title ?? "")) setMenu({ title: v || undefined }) }}
                  onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur() }} />
                <p className="sd-pop-l" style={{ marginTop: 4, opacity: .6 }}>Only changes your site. Your business name in Settings stays the same.</p>
                <p className="sd-pop-l">Menu links</p>
                {([["book", "Book", "booking"], ["shop", "Shop", "shop"], ["members", "Members", "community"]] as const).filter(([, , part]) => parts.includes(part)).map(([key, label, part]) => {
                  const hidden = (menu.hide ?? "").split(",").includes(part)
                  const flip = () => { const cur = new Set((menu.hide ?? "").split(",").filter(Boolean)); if (hidden) cur.delete(part); else cur.add(part); setMenu({ hide: [...cur].join(",") || undefined }) }
                  return (
                    <div key={key} className="sd-link">
                      <input className="sd-name" style={{ marginBottom: 6, opacity: hidden ? 0.45 : 1 }} maxLength={24} placeholder={label} defaultValue={menu[key] ?? ""} aria-label={`Menu link for ${label}`}
                        onBlur={(e) => { const v = e.currentTarget.value.trim(); if (v !== (menu[key] ?? "")) setMenu({ [key]: v || undefined } as Partial<Menu>) }}
                        onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur() }} />
                      <button type="button" className="sd-opt sd-link-t" onClick={flip} aria-pressed={!hidden}>{hidden ? "Show" : "Hide"}</button>
                    </div>
                  )
                })}
                <p className="sd-pop-l">Background</p>
                <div className="sd-sw">{[MENU_DEFAULT[studio.vibe].bg, ...SWATCH.filter((c) => c !== MENU_DEFAULT[studio.vibe].bg)].map((c) => <button key={c} type="button" aria-label={c} className={menu.bg.toLowerCase() === c.toLowerCase() ? "on" : ""} style={{ background: c }} onClick={() => setMenu({ bg: c })} />)}<label className="sd-sw-any" title="Any colour"><input type="color" value={menu.bg} onChange={(e) => setMenu({ bg: e.target.value })} />+</label></div>
                <p className="sd-pop-l">Words</p>
                <div className="sd-sw">{["#FFFFFF", "#F3EFE8", "#8B867E", "#22201D", "#141312"].map((c) => <button key={c} type="button" aria-label={c} className={menu.ink.toLowerCase() === c.toLowerCase() ? "on" : ""} style={{ background: c }} onClick={() => setMenu({ ink: c })} />)}<label className="sd-sw-any" title="Any colour"><input type="color" value={menu.ink} onChange={(e) => setMenu({ ink: e.target.value })} />+</label></div>
                <label className="sd-tg"><input type="checkbox" checked={menu.frost} onChange={(e) => setMenu({ frost: e.target.checked })} /><span>Frosted glass<small>See-through, softly blurred</small></span></label>
                <label className="sd-tg"><input type="checkbox" checked={menu.over} onChange={(e) => setMenu({ over: e.target.checked })} /><span>Float over the opening photo<small>The bar shows once they scroll past it</small></span></label>
              </>
            ) : (
              <>
                <p className="sd-pop-h">This button goes to</p>
                {(() => {
                  const cur = studio.sections.find((s) => s.id === pop.id)?.f.link ?? ""
                  return (
                    <>
                      {LINKS.filter(([k]) => !k || (k === "book" ? parts.includes("booking") : k === "shop" ? parts.includes("shop") : parts.includes("community"))).map(([k, l]) => (
                        <button key={k} type="button" className={"sd-opt" + (cur === k ? " on" : "")} onClick={() => { set(pop.id!, "link", k); setPop(null) }}>{k === "book" ? "All my services, to book" : l}</button>
                      ))}
                      {parts.includes("booking") && services.length > 0 && (
                        <>
                          <p className="sd-pop-l">One service, straight to booking it</p>
                          {services.map((v) => <button key={v.id} type="button" className={"sd-opt" + (cur === `svc:${v.id}` ? " on" : "")} onClick={() => { set(pop.id!, "link", `svc:${v.id}`); setPop(null) }}>{v.name}</button>)}
                        </>
                      )}
                      {parts.includes("booking") && new Set(services.map((v) => v.category)).size > 1 && (
                        <>
                          <p className="sd-pop-l">One group of services</p>
                          {[...new Set(services.map((v) => v.category))].map((c) => <button key={c} type="button" className={"sd-opt" + (cur === `cat:${c}` ? " on" : "")} onClick={() => { set(pop.id!, "link", `cat:${c}`); setPop(null) }}>{c}</button>)}
                        </>
                      )}
                      <p className="sd-pop-l">A web address</p>
                      <form className="sd-font-any" onSubmit={(e) => { e.preventDefault(); const raw = String(new FormData(e.currentTarget).get("u") ?? "").trim(); const v = cleanLink(`url:${/^https?:\/\//i.test(raw) ? raw : `https://${raw}`}`); if (v) { set(pop.id!, "link", v); setPop(null) } }}>
                        <input name="u" placeholder="instagram.com/yourpage" defaultValue={cur.startsWith("url:") ? cur.slice(4) : ""} /><button>Use it</button>
                      </form>
                    </>
                  )
                })()}
              </>
            )}
          </div>
        )}
        {!look && bars.map((b, i) => {
          const s = studio.sections.find((x) => x.id === b.id)
          if (!s) return null
          return (
            <div key={b.id} className="sd-sec" style={{ top: i === 0 ? Math.max(b.top + 12, 96) : b.top + 12 }}>
              <button type="button" className="sd-grip" aria-label="Drag to move" title="Drag to move"
                onPointerDown={(e) => { e.stopPropagation(); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); setDrag({ id: b.id, y: e.clientY, to: dropAt(e.clientY) }) }}
                onPointerMove={(e) => drag && setDrag({ ...drag, y: e.clientY, to: dropAt(e.clientY) })}
                onPointerUp={finishDrag}>⠿</button>
              <span>{label(s.type)}{(phone ? s.mhidden : s.hidden) ? (phone ? " · hidden on phones" : " · hidden") : ""}</span>
              <button type="button" onClick={() => move(b.id, -1)} disabled={i === 0} aria-label="Move up">↑</button>
              <button type="button" onClick={() => move(b.id, 1)} disabled={i === bars.length - 1} aria-label="Move down">↓</button>
              <button type="button" onClick={(e) => { e.stopPropagation(); const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); place("add", r, b.id); setPop((p) => p && { ...p, left: Math.max(10, p.left - 200) }) }} className="sd-plus">+ Add</button>
              <button type="button" onClick={(e) => { e.stopPropagation(); const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); place("colour", r, b.id); setPop((p) => p && { ...p, left: Math.max(10, p.left - 220) }) }} className="sd-plus" aria-label="Colours">Colour</button>
              {VIEWS[s.type] && <button type="button" onClick={(e) => { e.stopPropagation(); const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); place("view", r, b.id); setPop((p) => p && { ...p, left: Math.max(10, p.left - 220) }) }} className="sd-plus">Layout</button>}
              <button type="button" onClick={(e) => { e.stopPropagation(); const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); place("motion", r, b.id); setPop((p) => p && { ...p, left: Math.max(10, p.left - 220) }) }} className="sd-plus">Motion</button>
              <button type="button" onClick={() => toggle(b.id)}>{(phone ? s.mhidden : s.hidden) ? "Show" : "Hide"}</button>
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
      <input ref={file} type="file" accept="image/*,video/mp4,video/webm,video/quicktime" hidden onChange={pickPhoto} />
      <style>{CSS}</style>
    </div>
  )
}

const CSS = `
.sd{font-family:Jost,system-ui,sans-serif;color:#22201D}
.sd-bar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:20px;flex-wrap:wrap;background:#FBFAF8;border-bottom:1px solid #E3DFD9;padding:14px 20px}
.sd-motion{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#8B867E}.sd-motion select{border:1px solid #D9D4CC;background:#fff;border-radius:999px;padding:8px 12px;font:inherit;font-size:13px;color:#22201D}
.sd-fonts{display:grid;grid-template-columns:1fr 1fr minmax(220px,.8fr) auto;gap:28px;align-items:start;margin:0 20px;padding:18px 20px;border:1px solid #E3DFD9;background:#FBFAF8}
.sd-font-list{display:flex;flex-wrap:wrap;gap:6px}
.sd-font-list button{border:1px solid #D9D4CC;background:#fff;border-radius:999px;padding:8px 14px;font-size:15px;cursor:pointer;color:#22201D}
.sd-font-list button.on{background:#22201D;color:#fff;border-color:#22201D}
.sd-font-any{display:flex;gap:6px;margin-top:10px}.sd-font-any input{flex:1;border:0;border-bottom:1px solid #CFCAC2;background:transparent;padding:6px 0;font:inherit;font-size:13px;outline:none}.sd-font-any button{border:0;background:none;font:inherit;font-size:12.5px;text-decoration:underline;cursor:pointer}
.sd-x{border:0;background:none;color:#8B867E;font:inherit;font-size:13px;cursor:pointer}
@media (max-width:900px){.sd-fonts{grid-template-columns:1fr}}
.sd-grip{cursor:grab;touch-action:none;font-size:15px!important;letter-spacing:-1px}.sd-grip:active{cursor:grabbing}
.sd-drop{position:absolute;left:0;right:0;height:0;border-top:2px solid #22201D;z-index:30;pointer-events:none}
.sd-fl{display:grid;gap:2px;margin-top:10px}.sd-fl span{font-size:11px;color:#8B867E}.sd-fl input{border:0;border-bottom:1px solid #CFCAC2;background:transparent;padding:5px 0;font:inherit;font-size:13px;outline:none}
.sd-back{font-size:13px;color:#8B867E;text-decoration:none}
.sd-vibes{display:flex;gap:4px;background:#F0EDE8;border-radius:999px;padding:4px}
.sd-vibes button{border:0;background:none;border-radius:999px;padding:8px 16px;font:inherit;font-size:13px;color:#5D5953;cursor:pointer}
.sd-vibes button.on{background:#22201D;color:#fff}
.sd-acts{margin-left:auto;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.sd-state{font-size:12.5px;color:#8B867E;margin-right:6px}
.sd-align{display:flex;gap:6px}.sd-align button{flex:1;border:1px solid #D9D4CC;background:#fff;color:#22201D;border-radius:999px;padding:7px 0;font:inherit;font-size:12.5px;cursor:pointer}.sd-align button.on{background:#22201D;color:#fff;border-color:#22201D}
.sd-link{display:flex;gap:8px;align-items:center}.sd-link .sd-name{flex:1}.sd-link-t{width:auto!important;margin:0 0 6px!important;padding:6px 12px!important;white-space:nowrap}
.sd-size{display:flex;align-items:center;gap:10px}.sd-size input{flex:1;accent-color:#22201D}.sd-size b{font-weight:400;font-size:12px;min-width:38px;text-align:right}
.sd-on{background:#22201D!important;color:#fff!important;border-color:#22201D!important}
.sd-undo{padding:8px 12px!important;font-size:16px!important;line-height:1}.sd-undo:disabled{opacity:.35;cursor:default}
.sd-ghost{border:1px solid #D9D4CC;background:#fff;color:#22201D;border-radius:999px;padding:9px 16px;font:inherit;font-size:13px;cursor:pointer;text-decoration:none}
.sd-save{border:0;background:#22201D;color:#fff;border-radius:999px;padding:10px 22px;font:inherit;font-size:13px;cursor:pointer}
.sd-save:disabled{background:#CFCAC2;cursor:default}
.sd-help{font-size:13px;color:#8B867E;margin:14px 20px}
.sd-tools{display:contents}.sd-only-m{display:none!important}
@media (max-width:700px){
  .sd{--dock:64px;padding-bottom:calc(var(--dock) + env(safe-area-inset-bottom))}
  .sd-bar{flex-wrap:nowrap;gap:10px;padding:10px 14px}
  .sd-acts{gap:8px;flex-wrap:nowrap}.sd-no-m{display:none!important}
  .sd-state{font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:42vw}
  .sd-tools{position:fixed;left:0;right:0;bottom:0;z-index:45;display:flex;align-items:center;gap:10px;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none;padding:10px 12px calc(10px + env(safe-area-inset-bottom));background:rgba(251,250,248,.96);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-top:1px solid #E3DFD9}
  .sd-tools::-webkit-scrollbar{display:none}
  .sd-tools>*{flex-shrink:0}.sd-tools .sd-vibes button{padding:7px 12px;white-space:nowrap}.sd-tools .sd-ghost{white-space:nowrap}
  .sd-only-m{display:inline-flex!important}
  .sd-help{display:none}
  .sd .ds-tabs{position:relative;bottom:auto}
  .sd-sec{right:8px;max-width:calc(100% - 16px);overflow-x:auto;scrollbar-width:none;padding-left:8px}
  .sd-sec span{display:none}.sd-sec button{white-space:nowrap;flex-shrink:0}
}
.sd-page{position:relative;margin:0 20px;border:1px solid #E3DFD9;overflow:clip;transition:max-width .3s}
.sd-pop{position:absolute;z-index:40;width:320px;background:#FBFAF8;border:1px solid #E3DFD9;box-shadow:0 14px 40px rgba(0,0,0,.14);padding:16px 18px;color:#22201D;font:400 13px Jost,system-ui,sans-serif}
.sd-pop-h{margin:0 0 10px;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#8B867E}
.sd-pop-l{margin:12px 0 6px;font-size:12px;color:#5D5953}
.sd-name{width:100%;box-sizing:border-box;border:1px solid #DDD8D1;border-radius:10px;padding:8px 10px;font:inherit;font-size:14px;color:#1A1A1A;outline:none}
.sd-name:focus{border-color:#1A1A1A}
.sd-sw{display:flex;flex-wrap:wrap;gap:6px}
.sd-sw button,.sd-sw-any{width:26px;height:26px;border-radius:999px;border:1px solid #D9D4CC;cursor:pointer;padding:0}
.sd-sw button.on{outline:2px solid #22201D;outline-offset:2px}
.sd-sw-any{position:relative;display:grid;place-items:center;font-size:14px;color:#5D5953;background:#fff;overflow:hidden}
.sd-sw-any input{position:absolute;inset:0;opacity:0;cursor:pointer}
.sd-tg{display:flex;gap:10px;align-items:flex-start;margin-top:14px;cursor:pointer}.sd-tg input{margin-top:3px;accent-color:#22201D}.sd-tg small{display:block;color:#8B867E;font-size:11.5px}
.sd-opt{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid #EEEBE6;background:none;padding:10px 2px;font:inherit;font-size:13.5px;cursor:pointer;color:#22201D}.sd-opt.on{font-weight:500}.sd-opt.on::after{content:" ✓"}
.sd-page.phone{max-width:390px;margin:0 auto;border-radius:28px}
.sd-page.phone .sd-sec span{display:none}
.sd-sec{position:absolute;right:12px;z-index:20;display:flex;align-items:center;gap:2px;background:rgba(255,255,255,.95);border:1px solid #E3DFD9;border-radius:999px;padding:4px 6px 4px 14px;font-size:12px;color:#5D5953;box-shadow:0 2px 10px rgba(0,0,0,.06)}
.sd-sec span{margin-right:6px}
.sd-sec button{border:0;background:none;width:30px;height:28px;border-radius:999px;cursor:pointer;font:inherit;font-size:12px;color:#22201D}
.sd-sec button:hover:not(:disabled){background:#F0EDE8}
.sd-sec button:disabled{opacity:.3;cursor:default}
.sd-sec .sd-plus{width:auto;padding:0 10px;font-weight:500}
.sd-add{margin:20px;display:flex;justify-content:center}
.sd-add-list{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.sd-add-list button{border:1px solid #D9D4CC;background:#fff;border-radius:999px;padding:9px 16px;font:inherit;font-size:13px;cursor:pointer}
.sd-add-list .sd-x{border-color:transparent;color:#8B867E}
`

// Pick a colour straight off the page, from her photo or anything on screen. Shows only where the browser can do it.
function Dropper({ on }: { on: (hex: string) => void }) {
  const [can, setCan] = useState(false)
  useEffect(() => setCan(typeof window !== "undefined" && "EyeDropper" in window), [])
  if (!can) return null
  return (
    <button type="button" className="sd-sw-any" title="Pick a colour from the page" aria-label="Pick a colour from the page"
      onClick={async () => { try { const r = await new (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper().open(); if (/^#[0-9a-f]{6}$/i.test(r.sRGBHex)) on(r.sRGBHex) } catch {} }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M14 4l6 6M17 7l-9.5 9.5L4 20l3.5-3.5M12 6l6 6" /></svg>
    </button>
  )
}
