"use client"

import { useActionState, useEffect, useRef, useState, useTransition } from "react"
import { createPortal } from "react-dom"
import { addHome, saveHome, uploadHomePhoto, removeHomePhoto, setHomeStatus, removeHome, setOfferStatus, type HomeResult } from "./homes-actions"
import { OfferForm, FollowUpForm, type OfferView, type DocView, type FormView } from "./offer-forms"

// Shrink a chosen photo in the browser to a sharp JPEG, so phone photos upload quickly
// and fit the upload limit. Also turns iPhone photos into a format every browser shows.
async function shrinkPhoto(file: File): Promise<Blob | null> {
  try {
    const url = URL.createObjectURL(file)
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image()
      i.onload = () => res(i)
      i.onerror = rej
      i.src = url
    })
    const scale = Math.min(1, 1800 / Math.max(img.naturalWidth, img.naturalHeight))
    const c = document.createElement("canvas")
    c.width = Math.round(img.naturalWidth * scale)
    c.height = Math.round(img.naturalHeight * scale)
    c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height)
    URL.revokeObjectURL(url)
    return await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", 0.86))
  } catch {
    return null
  }
}

export type HomeView = {
  id: string
  address: string
  clientAddress: string // what the client sees, when it differs; "" when it's the same
  listingUrl: string
  photoUrl: string // the card's photo, from the listing or typed in
  price: string // "1285000", or ""
  beds: string
  baths: string
  clientNote: string // the agent's note the client sees on the card
  agentName: string
  agentBrokerage: string
  agentEmail: string
  agentPhone: string
  notes: string
  status: "active" | "passed"
  showDate: string // yyyy-mm-dd in the realtor's time zone, or ""
  showTime: string // HH:mm, or ""
  showLabel: string // "Thursday, October 22 at 4 PM", or ""
  shown: boolean // the showing time has passed
  offer: OfferView | null // the latest offer on this home
  clientNotes: string // what the client wrote on their own page
  clientAsked: string // the day they tapped "I'd like to make an offer", or ""
  lit?: boolean // the client did something on this home since the agent last looked
}

type View = "home" | "offer" | "follow"

// The one next move for a house, in plain words.
function nextMove(h: HomeView, first: string): { line: string; action: string; dot: boolean; view: View } {
  const o = h.offer
  if (o?.status === "sent")
    return {
      line: `Offer of ${o.amount} sent ${o.sentLabel}.${o.goodLabel ? ` Good until ${o.goodLabel}.` : ""}`,
      action: "Follow up",
      dot: o.soon,
      view: "follow",
    }
  if (o?.status === "countered") return { line: `They countered your ${o.amount} offer.`, action: "Make a new offer", dot: true, view: "offer" }
  if (o?.status === "accepted") return { line: `Offer of ${o.amount} accepted.`, action: "Open", dot: false, view: "home" }
  if (o?.status === "declined") return { line: `Your ${o.amount} offer was declined.`, action: "Make a new offer", dot: false, view: "offer" }
  if (h.clientAsked)
    return { line: `${first || "Your client"} asked to make an offer on ${h.clientAsked}.`, action: "Make an offer", dot: true, view: "offer" }
  if (!h.showLabel) return { line: "No showing set yet.", action: "Set the showing", dot: false, view: "home" }
  if (!h.shown) return { line: `Showing ${h.showLabel}.`, action: "Open", dot: false, view: "home" }
  if (!h.notes) return { line: `Seen ${h.showLabel.replace(/ at .*/, "")}. How did it go?`, action: first ? `Add ${first}'s notes` : "Add notes", dot: true, view: "home" }
  return { line: `\u201c${h.notes.length > 70 ? h.notes.slice(0, 70) + "\u2026" : h.notes}\u201d`, action: "Make an offer", dot: false, view: "offer" }
}

const input =
  "w-full rounded-xl border border-lxhair bg-white px-3.5 py-2.5 text-[15px] outline-none focus:border-lxink focus:ring-2 focus:ring-lxink/10"

export default function Homes({
  clientId,
  clientFirst,
  clientFull,
  homes,
  docs,
  forms = [],
  assistantName = "Diana",
}: {
  clientId: string
  clientFirst: string
  clientFull: string
  homes: HomeView[]
  docs: DocView[]
  forms?: FormView[]
  assistantName?: string
}) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [startView, setStartView] = useState<View>("home")
  const [showPassed, setShowPassed] = useState(false)
  const [state, add, adding] = useActionState<HomeResult | null, FormData>(addHome, null)
  const formRef = useRef<HTMLFormElement>(null)
  useEffect(() => {
    if (state?.ok) formRef.current?.reset()
  }, [state])

  const active = homes.filter((h) => h.status === "active")
  const passed = homes.filter((h) => h.status === "passed")
  const list = showPassed ? [...active, ...passed] : active
  const open = homes.find((h) => h.id === openId) ?? null
  // Which homes lit up when she opened the jacket. Held for the visit, like "New from".
  const [litIds] = useState(() => new Set(homes.filter((h) => h.lit).map((h) => h.id)))
  // "New from Kelly" names a home: tapping it opens that home here.
  useEffect(() => {
    const on = (e: Event) => {
      const id = (e as CustomEvent<string>).detail
      if (!homes.some((h) => h.id === id)) return
      if (homes.find((h) => h.id === id)?.status === "passed") setShowPassed(true)
      setStartView("home")
      setOpenId(id)
    }
    window.addEventListener("mb-open-home", on)
    return () => window.removeEventListener("mb-open-home", on)
  }, [homes])

  return (
    <section className="border-b border-lxhair bg-white px-6 py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[15px] font-semibold">Homes</h2>
        {homes.length > 0 && (
          <p className="text-[13px] text-lxsoft">
            {active.length} {active.length === 1 ? "home" : "homes"}
            {passed.length > 0 && (
              <>
                {" "}
                &middot; {passed.length} passed &middot;{" "}
                <button onClick={() => setShowPassed((v) => !v)} className="underline underline-offset-2">
                  {showPassed ? "Hide" : "Show"}
                </button>
              </>
            )}
          </p>
        )}
      </div>

      <form ref={formRef} action={add} className="mt-3 flex items-center gap-2 rounded-xl border border-lxhair bg-white p-1.5 pl-4">
        <input type="hidden" name="clientId" value={clientId} />
        <input
          name="home"
          placeholder="Paste a Zillow link or an address"
          className="min-w-0 flex-1 bg-transparent py-1.5 text-[15px] outline-none placeholder:text-[#a5a19a]"
        />
        <button disabled={adding} className="shrink-0 rounded-lg bg-lxfill px-4 py-2 text-sm font-medium disabled:opacity-60">
          {adding ? "Adding…" : "Add home"}
        </button>
      </form>
      {state && !state.ok && <p className="mt-2 text-sm text-[#b42318]">{state.message}</p>}

      {list.length > 0 && (
        <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {list.map((h) => {
            const m = nextMove(h, clientFirst)
            const isPassed = h.status === "passed"
            const lit = litIds.has(h.id)
            return (
              <div
                key={h.id}
                className={`relative flex w-[300px] shrink-0 flex-col justify-between rounded-2xl border bg-white p-4 ${lit ? "border-lxgold shadow-[0_0_0_1px_#C2A46B]" : "border-lxhair"} ${isPassed ? "opacity-60" : ""}`}
              >
                {lit && <span className="absolute right-4 top-4 h-[8px] w-[8px] rounded-full bg-lxgold" aria-label={`New from ${clientFirst || "your client"}`} />}
                <button onClick={() => { setStartView("home"); setOpenId(h.id) }} className="text-left">
                  <p className="truncate pr-4 text-[15.5px] font-semibold">{h.address.split(",")[0]}</p>
                  <p className="mt-1 line-clamp-2 text-[13.5px] text-lxsoft">
                    {m.dot && !isPassed && <span className="mr-2 inline-block h-[7px] w-[7px] rounded-full bg-lxink align-[1px]" />}
                    {isPassed ? "Passed." : m.line}
                  </p>
                  {/* What the client said, and what the agent told them, right on the card */}
                  {h.clientNotes && (
                    <div className={`mt-3 border-l-2 pl-2.5 ${lit ? "border-lxgold" : "border-lxhair"}`}>
                      <p className="text-[11px] uppercase tracking-[.1em] text-lxsoft">{clientFirst ? `${clientFirst}\u2019s note` : "Their note"}</p>
                      <p className="mt-0.5 line-clamp-3 text-[13.5px] text-lxink">{`\u201c${h.clientNotes}\u201d`}</p>
                    </div>
                  )}
                  {h.clientNote && (
                    <div className="mt-2.5 border-l-2 border-lxhair pl-2.5">
                      <p className="text-[11px] uppercase tracking-[.1em] text-lxsoft">{clientFirst ? `Your note to ${clientFirst}` : "Your note"}</p>
                      <p className="mt-0.5 line-clamp-2 text-[13.5px] text-lxsoft">{h.clientNote}</p>
                    </div>
                  )}
                </button>
                {!isPassed && (
                  <button
                    onClick={() => {
                      setStartView(m.view)
                      setOpenId(h.id)
                    }}
                    className="mt-3 self-start rounded-[2px] border border-lxink bg-transparent px-4 py-2 text-[13.5px] text-lxink"
                  >
                    {m.action}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {open && createPortal(<HomePanel key={open.id} home={open} clientFirst={clientFirst} clientFull={clientFull} docs={docs} forms={forms} assistantName={assistantName} startView={startView} onClose={() => setOpenId(null)} />, document.body)}
    </section>
  )
}

function HomePanel({
  home,
  clientFirst,
  clientFull,
  docs,
  forms,
  assistantName,
  startView,
  onClose,
}: {
  home: HomeView
  clientFirst: string
  clientFull: string
  docs: DocView[]
  forms: FormView[]
  assistantName: string
  startView: View
  onClose: () => void
}) {
  const [view, setView] = useState<View>(startView === "follow" && !home.offer ? "home" : startView)
  const [state, save, saving] = useActionState<HomeResult | null, FormData>(saveHome, null)
  const [pending, start] = useTransition()
  const m = nextMove(home, clientFirst)
  const [photoBusy, setPhotoBusy] = useState(false)
  const [photoMsg, setPhotoMsg] = useState("")
  // The agent chose a photo: shrink it here, upload it, and put it on the card.
  const pickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ""
    if (!f) return
    setPhotoBusy(true)
    setPhotoMsg("")
    const blob = await shrinkPhoto(f)
    if (!blob) {
      setPhotoBusy(false)
      setPhotoMsg("That photo couldn't be opened here. Try a JPG or PNG.")
      return
    }
    const fd = new FormData()
    fd.set("homeId", home.id)
    fd.set("photo", new File([blob], "photo.jpg", { type: "image/jpeg" }))
    // A page left open across an update can't reach the new version: a refresh fixes it.
    const r = await uploadHomePhoto(fd).catch(() => ({ ok: false, message: "That didn't go through. Refresh the page and upload the photo again.", url: undefined }))
    setPhotoBusy(false)
    if (r.ok && r.url) set("photoUrl", r.url)
    setPhotoMsg(r.ok ? "" : r.message)
  }
  const [v, setV] = useState({
    address: home.address,
    clientAddress: home.clientAddress,
    photoUrl: home.photoUrl,
    price: home.price,
    beds: home.beds,
    baths: home.baths,
    clientNote: home.clientNote,
    showDate: home.showDate,
    showTime: home.showTime,
    agentName: home.agentName,
    agentBrokerage: home.agentBrokerage,
    agentEmail: home.agentEmail,
    agentPhone: home.agentPhone,
    notes: home.notes,
    listingUrl: home.listingUrl,
  })
  const set = (k: keyof typeof v, val: string) => setV((o) => ({ ...o, [k]: val }))
  // Saved: close, so the card on the page shows the change right away.
  useEffect(() => {
    if (state?.ok) onClose()
  }, [state, onClose])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[60]">
      <div onClick={onClose} className="absolute inset-0 bg-lxink/30" />
      <aside className="absolute inset-y-0 right-0 w-full overflow-y-auto bg-white px-6 py-6 shadow-2xl sm:w-[480px] sm:px-8">
        <button onClick={onClose} aria-label="Close" className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-lxfill text-lxsoft">
          &#x2715;
        </button>

        {view === "offer" ? (
          <OfferForm home={home} clientFull={clientFull} docs={docs} forms={forms} assistantName={assistantName} onBack={() => setView("home")} onDone={onClose} />
        ) : view === "follow" && home.offer ? (
          <FollowUpForm
            offer={home.offer}
            street={home.address.split(",")[0]}
            agentName={home.agentName}
            clientFirst={clientFirst}
            onBack={() => setView("home")}
            onDone={onClose}
          />
        ) : (
        <>
        <h3 className="pr-12 font-serif text-[26px] leading-tight">{home.address.split(",")[0]}</h3>
        <p className="mt-1 text-sm text-lxsoft">
          {home.address.split(",").slice(1).join(",").trim()}
          {home.listingUrl && (
            <>
              {home.address.includes(",") ? " · " : ""}
              <a href={home.listingUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                Open listing
              </a>
            </>
          )}
        </p>

        {home.status === "active" && (
          <div className="mt-5 rounded-2xl border border-lxgold/50 bg-[#fdf6f8] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-lxgolddeep">Next move</p>
            <p className="mt-1.5 text-[15px] leading-relaxed">{m.line}</p>
            {(m.view === "offer" || m.view === "follow") && (
              <button type="button" onClick={() => setView(m.view)} className="mt-3 rounded-full bg-lxink px-4 py-2 text-[13.5px] font-medium text-white">
                {m.action === "Follow up" ? `Follow up with ${home.agentName.trim().split(/\s+/)[0] || "the listing agent"}` : m.action}
              </button>
            )}
          </div>
        )}

        {home.offer && (
          <div className="mt-6">
            <p className="mb-2 text-xs font-medium uppercase tracking-[.14em] text-[#8f8b84]">The offer</p>
            <p className="text-[14.5px]">
              <b className="font-medium">{home.offer.amount}</b> sent {home.offer.sentLabel}
              {home.agentName ? ` to ${home.agentName}` : ""}
              {home.offer.followedUp ? " \u00b7 followed up" : ""}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(["sent", "countered", "accepted", "declined"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  disabled={pending}
                  onClick={() => start(() => setOfferStatus(home.offer!.id, st))}
                  className={`rounded-full border px-3 py-1.5 text-[13px] capitalize ${
                    home.offer!.status === st ? "border-lxink bg-lxink text-white" : "border-lxhair text-lxsoft"
                  }`}
                >
                  {st === "sent" ? "Waiting" : st}
                </button>
              ))}
            </div>
          </div>
        )}
        {!home.offer && m.view !== "offer" && home.status === "active" && (
          <button type="button" onClick={() => setView("offer")} className="mt-4 text-sm font-medium underline underline-offset-2">
            Make an offer on this home
          </button>
        )}

        <form action={save} className="mt-6 space-y-6">
          <input type="hidden" name="homeId" value={home.id} />

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[.14em] text-[#8f8b84]">Address</p>
            <input name="address" value={v.address} onChange={(e) => set("address", e.target.value)} placeholder="Street, town, state and zip" className={input} aria-label="Address" required minLength={5} />
            <input name="clientAddress" value={v.clientAddress} onChange={(e) => set("clientAddress", e.target.value)} placeholder="Same as above" className={`${input} mt-3`} aria-label="Address your client sees" />
            <p className="mt-1.5 text-xs text-[#8f8b84]">The second line is what your client sees on their page. Leave it blank to show the address above.</p>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[.14em] text-[#8f8b84]">Showing</p>
            <div className="grid grid-cols-2 gap-3">
              <input type="date" name="showDate" value={v.showDate} onChange={(e) => set("showDate", e.target.value)} className={input} aria-label="Showing date" />
              <input type="time" name="showTime" value={v.showTime} onChange={(e) => set("showTime", e.target.value)} className={input} aria-label="Showing time" />
            </div>
            <p className="mt-1.5 text-xs text-[#8f8b84]">It goes on your calendar too.</p>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[.14em] text-[#8f8b84]">Listing agent</p>
            <div className="grid grid-cols-2 gap-3">
              <input name="agentName" value={v.agentName} onChange={(e) => set("agentName", e.target.value)} placeholder="Name" className={input} />
              <input name="agentBrokerage" value={v.agentBrokerage} onChange={(e) => set("agentBrokerage", e.target.value)} placeholder="Brokerage" className={input} />
              <input name="agentEmail" type="email" value={v.agentEmail} onChange={(e) => set("agentEmail", e.target.value)} placeholder="Email" className={input} />
              <input name="agentPhone" type="tel" value={v.agentPhone} onChange={(e) => set("agentPhone", e.target.value)} placeholder="Phone" className={input} />
            </div>
          </div>

          <div>
            {home.clientNotes && (
              <div className="mb-4 rounded-xl bg-lxfill px-4 py-3">
                <p className="text-xs font-medium uppercase tracking-[.14em] text-[#8f8b84]">{clientFirst ? `In ${clientFirst}'s words` : "In their words"}</p>
                <p className="mt-1 whitespace-pre-wrap text-[14.5px]">{home.clientNotes}</p>
              </div>
            )}
            <p className="mb-2 text-xs font-medium uppercase tracking-[.14em] text-[#8f8b84]">{clientFirst ? `${clientFirst}'s notes` : "Notes"}</p>
            <textarea name="notes" rows={3} value={v.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Loved the kitchen. Backyard is small." className={input} />
          </div>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[.14em] text-[#8f8b84]">Listing link</p>
            <input name="listingUrl" value={v.listingUrl} onChange={(e) => set("listingUrl", e.target.value)} placeholder="Zillow or listing link" className={input} />
          </div>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[.14em] text-[#8f8b84]">{clientFirst ? `On ${clientFirst}'s card` : "On their card"}</p>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  ["price", "Price", "numeric", "1,285,000"],
                  ["beds", "Beds", "decimal", "4"],
                  ["baths", "Baths", "decimal", "3.5"],
                ] as const
              ).map(([key, label, mode, hint]) => (
                <label key={key} className="block">
                  <span className="mb-1 block text-xs text-[#8f8b84]">{label}</span>
                  <input name={key} inputMode={mode} value={v[key]} onChange={(e) => set(key, e.target.value)} placeholder={hint} className={input} />
                </label>
              ))}
            </div>
            <div className="mt-4">
              <span className="mb-1 block text-xs text-[#8f8b84]">Photo</span>
              {v.photoUrl ? (
                // A photo is set: show it, with Replace and Remove. The link stays out of sight.
                <div className="flex items-center gap-4">
                  <input type="hidden" name="photoUrl" value={v.photoUrl} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={v.photoUrl} alt="" referrerPolicy="no-referrer" className="h-20 w-28 shrink-0 rounded-md border border-lxhair object-cover" />
                  <label className={`cursor-pointer text-sm text-lxink [border-bottom:1px_solid_#C2A46B] ${photoBusy ? "pointer-events-none opacity-50" : ""}`}>
                    <input type="file" accept="image/*" className="sr-only" onChange={pickPhoto} />
                    {photoBusy ? "Uploading\u2026" : "Replace"}
                  </label>
                  <button
                    type="button"
                    disabled={photoBusy}
                    onClick={async () => {
                      setPhotoBusy(true)
                      setPhotoMsg("")
                      const r = await removeHomePhoto(home.id).catch(() => ({ ok: false, message: "Couldn't remove the photo. Please try again." }))
                      setPhotoBusy(false)
                      if (r.ok) set("photoUrl", "")
                      else setPhotoMsg(r.message)
                    }}
                    className="text-sm text-[#8f8b84] underline-offset-4 hover:text-lxink hover:underline disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <input name="photoUrl" value={v.photoUrl} onChange={(e) => set("photoUrl", e.target.value)} placeholder="Paste a photo link" className={`${input} flex-1`} aria-label="Photo link" />
                  <label className={`shrink-0 cursor-pointer text-sm text-lxink [border-bottom:1px_solid_#C2A46B] ${photoBusy ? "pointer-events-none opacity-50" : ""}`}>
                    <input type="file" accept="image/*" className="sr-only" onChange={pickPhoto} />
                    {photoBusy ? "Uploading\u2026" : "Upload photo"}
                  </label>
                </div>
              )}
            </div>
            {photoMsg && <p className="mt-1.5 text-xs text-[#b42318]">{photoMsg}</p>}
            <textarea name="clientNote" rows={2} value={v.clientNote} onChange={(e) => set("clientNote", e.target.value)} placeholder={clientFirst ? `Your note to ${clientFirst}` : "Your note to your client"} className={`${input} mt-3`} aria-label="Your note to your client" />
            <p className="mt-1.5 text-xs text-[#8f8b84]">These fill in from the listing link when the site allows. {clientFirst || "Your client"} sees them on the home&rsquo;s card.</p>
          </div>

          <div className="flex items-center gap-3">
            <button disabled={saving} className="rounded-full bg-lxink px-6 py-2.5 text-[15px] font-medium text-white disabled:opacity-60">
              {saving ? "Saving…" : "Save"}
            </button>
            {state?.message && <span className={`text-sm ${state.ok ? "text-[#1f5b33]" : "text-[#b42318]"}`}>{state.ok ? "✓ " : ""}{state.message}</span>}
          </div>
        </form>

        <div className="mt-8 flex gap-5 border-t border-lxhair pt-5 text-sm text-lxsoft">
          <button
            disabled={pending}
            onClick={() => start(() => setHomeStatus(home.id, home.status === "active" ? "passed" : "active"))}
            className="underline underline-offset-2"
          >
            {home.status === "active" ? `${clientFirst || "They"} passed on this home` : "Bring this home back"}
          </button>
          <button
            disabled={pending}
            onClick={() => {
              if (confirm("Remove this home?")) start(async () => { await removeHome(home.id); onClose() })
            }}
            className="underline underline-offset-2"
          >
            Remove
          </button>
        </div>
        </>
        )}
      </aside>
    </div>
  )
}
