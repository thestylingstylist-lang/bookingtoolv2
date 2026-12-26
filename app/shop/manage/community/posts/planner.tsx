"use client"

import WordsCard, { LOOKS, parseLook, cleanLook } from "@/app/store/[slug]/community/words-card"
import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { planPost, movePost, swapPosts, flagPost, removePost } from "../actions"
import { mediaUploadUrl } from "@/app/store/[slug]/community/actions"

// What each look shows in the picker.
const SAMPLE: Record<string, string> = { moments: "moments we've been\nloving\n\nthis week", statement: "Look at you.\n\nDoing what you said you would.", luxe: "Less is luxurious.\n\nA little goes a long way.", silence: "The Quiet of Style", magazine: "YOUR\nbest life\nis here", notebook: "THE PLAN\nis the glue.\n\nThat means:\n— know who you serve\n— show up every week" }
export type PlanPost = { id: string; caption: string | null; look?: string | null; media: { url: string; type: "image" | "video" }[]; at: string; draft: boolean; hidden: boolean; pinned: boolean; mine: boolean; author: string }
type Ev = { id: string; title: string; day: string; time: string }

const TZ = "America/New_York"
const dayOf = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ })
const timeOf = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit" })
const nice = (iso: string) => new Date(iso).toLocaleDateString("en-US", { timeZone: TZ, weekday: "short", month: "short", day: "numeric" }) + " · " + timeOf(iso)
const pill = (on: boolean) => "flex items-center gap-2 rounded-full px-4 py-[9px] text-[13px] " + (on ? "bg-white text-lxink shadow-[0_2px_8px_rgba(0,0,0,.06)]" : "bg-[#F1EFEC] text-lxsoft hover:text-lxink")

export default function Planner({ slug, name, circle, posts, events, brand = [] }: { slug: string; name: string; circle: string; posts: PlanPost[]; events: Ev[]; brand?: string[] }) {
  const router = useRouter()
  const [view, setView] = useState<"grid" | "calendar" | "drafts">("grid")
  const [edit, setEdit] = useState<PlanPost | "new" | null>(null)
  const [drag, setDrag] = useState<string | null>(null)
  const [, start] = useTransition()
  const now = Date.now()
  const out = posts.filter((p) => !p.draft)
  // The grid is the feed as it will look: pinned first, then newest, scheduled ones at the top.
  const grid = useMemo(() => [...out].sort((a, b) => Number(b.pinned) - Number(a.pinned) || +new Date(b.at) - +new Date(a.at)), [out])
  const drafts = posts.filter((p) => p.draft)
  const scheduled = out.filter((p) => +new Date(p.at) > now && !p.hidden).length
  const act = (fn: () => Promise<unknown>) => start(async () => { await fn(); router.refresh() })

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button className={pill(view === "grid")} onClick={() => setView("grid")}>Grid</button>
          <button className={pill(view === "calendar")} onClick={() => setView("calendar")}>Calendar</button>
          <button className={pill(view === "drafts")} onClick={() => setView("drafts")}>Drafts{drafts.length ? <em className="rounded-[7px] bg-[#F8D2BE] px-[7px] py-px text-[11.5px] not-italic text-lxink">{drafts.length}</em> : null}</button>
        </div>
        <button className="inline-flex items-center rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white" onClick={() => setEdit("new")}>+ Write a post</button>
      </div>
      <p className="m-0 text-[13px] text-lxsoft">{view === "calendar" ? "Drag a post to another day to move it. Events show for planning around them." : view === "grid" ? `How your feed will look${scheduled ? `, with ${scheduled} scheduled at the top` : ""}. Drag one post onto another to swap when they go out.` : "Posts you've started. Open one to finish or schedule it."}</p>

      {view === "calendar" ? (
        <Calendar posts={out} events={events} drag={drag} setDrag={setDrag} onOpen={setEdit} onMove={(id, d) => act(() => movePost(id, d))} />
      ) : (
        <div className="grid grid-cols-2 gap-5 md:grid-cols-3 xl:grid-cols-4">
          {(view === "grid" ? grid : drafts).map((p) => (
            <div key={p.id} draggable={view === "grid"} onDragStart={() => setDrag(p.id)} onDragEnd={() => setDrag(null)} onDragOver={(e) => drag && drag !== p.id && e.preventDefault()} onDrop={() => { if (drag && drag !== p.id) act(() => swapPosts(drag, p.id)); setDrag(null) }} className={"group " + (drag === p.id ? "opacity-40" : "")}>
              <button onClick={() => setEdit(p)} className={"relative block aspect-[4/5] w-full overflow-hidden rounded-[20px] text-left " + (p.hidden ? "opacity-50 " : "") + (p.media.length ? "bg-[#1F1A14]" : "border border-[#E3DFD9] bg-[#FBF9F5]")}>
                {p.media[0] ? (p.media[0].type === "video" ? <video src={p.media[0].url} muted className="h-full w-full object-cover" /> : <img src={p.media[0].url} alt="" className="h-full w-full object-cover" />) : <span className="absolute inset-0"><WordsCard look={p.look ?? undefined} text={p.caption ?? ""} /></span>}
                <span className="absolute left-3 top-3 flex gap-1.5">
                  {p.pinned && <em className="rounded-full bg-white px-3 py-1 text-[11px] not-italic text-lxink">Pinned</em>}
                  {!p.draft && +new Date(p.at) > now && <em className="rounded-full bg-[#D6E6EC] px-3 py-1 text-[11px] not-italic text-lxink">Scheduled</em>}
                  {p.hidden && <em className="rounded-full bg-[#ECE9E4] px-3 py-1 text-[11px] not-italic text-lxink">Hidden</em>}
                </span>
              </button>
              {p.media.length > 0 && p.caption && <p className="m-0 mt-2.5 line-clamp-2 whitespace-pre-line text-[13.5px] text-lxink">{p.caption}</p>}
              <p className="m-0 mt-1 text-[12px] text-lxsoft">{p.author} · {p.draft ? "Draft" : nice(p.at)}</p>
              <p className="m-0 mt-1.5 flex gap-3.5 text-[12px] text-lxsoft">
                <button className="hover:text-lxink" onClick={() => act(() => flagPost(p.id, "pinned", !p.pinned))}>{p.pinned ? "Unpin" : "Pin"}</button>
                <button className="hover:text-lxink" onClick={() => act(() => flagPost(p.id, "hidden", !p.hidden))}>{p.hidden ? "Show" : "Hide"}</button>
                {p.mine && <button className="hover:text-lxink" onClick={() => setEdit(p)}>Edit</button>}
                <button className="hover:text-lxink" onClick={() => confirm("Delete this post for good?") && act(() => removePost(p.id))}>Delete</button>
              </p>
            </div>
          ))}
          {(view === "grid" ? grid : drafts).length === 0 && <p className="col-span-full m-0 text-[13.5px] text-lxsoft">{view === "grid" ? "Nothing posted yet. Write your first post, or schedule a week of them." : "No drafts."}</p>}
        </div>
      )}
      {edit && <Editor slug={slug} name={name} circle={circle} brand={brand} post={edit === "new" ? null : edit} close={() => setEdit(null)} saved={() => { setEdit(null); router.refresh() }} />}
    </>
  )
}

function Calendar({ posts, events, drag, setDrag, onOpen, onMove }: { posts: PlanPost[]; events: Ev[]; drag: string | null; setDrag: (s: string | null) => void; onOpen: (p: PlanPost) => void; onMove: (id: string, day: string) => void }) {
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const first = new Date(month)
  const startPad = (first.getDay() + 6) % 7
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((startPad + daysIn) / 7) * 7 }, (_, i) => { const n = i - startPad + 1; return n >= 1 && n <= daysIn ? new Date(month.getFullYear(), month.getMonth(), n) : null })
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
  const today = key(new Date())
  const [over, setOver] = useState<string | null>(null)
  return (
    <div>
      <div className="mb-3 flex items-center gap-4">
        <button aria-label="Previous month" className="grid h-9 w-9 place-items-center rounded-full bg-[#F1EFEC]" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>&lsaquo;</button>
        <p className="m-0 min-w-[150px] text-center font-lux text-[24px] text-lxink">{month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>
        <button aria-label="Next month" className="grid h-9 w-9 place-items-center rounded-full bg-[#F1EFEC]" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>&rsaquo;</button>
      </div>
      <div className="grid grid-cols-7 border-t border-[#E3DFD9] text-[11px] uppercase tracking-[.16em] text-[#8a857d]">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="py-2.5 pl-2">{d}</span>)}</div>
      <div className="grid grid-cols-7 border-t border-[#E3DFD9]">
        {cells.map((d, i) => {
          const k = d ? key(d) : `x${i}`
          const dayPosts = d ? posts.filter((p) => dayOf(p.at) === k) : []
          const dayEvents = d ? events.filter((e) => e.day === k) : []
          return (
            <div key={k} onDragOver={(e) => { if (d && drag) { e.preventDefault(); setOver(k) } }} onDragLeave={() => setOver(null)} onDrop={() => { if (d && drag) onMove(drag, k); setDrag(null); setOver(null) }}
              className={"min-h-[118px] border-b border-r border-[#E3DFD9] p-1.5 " + (i % 7 === 0 ? "border-l " : "") + (over === k ? "bg-white/70" : "")}>
              {d && <p className={"m-0 mb-1 pl-1 text-[12px] " + (k === today ? "font-medium text-lxink" : "text-[#8a857d]")}>{d.getDate()}</p>}
              {dayEvents.map((e) => <p key={e.id} className="m-0 mb-1 truncate rounded-[8px] bg-[#D6E6EC] px-2 py-1 text-[11px] text-lxink">{e.time} · {e.title}</p>)}
              {dayPosts.map((p) => (
                <button key={p.id} draggable onDragStart={() => setDrag(p.id)} onDragEnd={() => setDrag(null)} onClick={() => onOpen(p)} className={"mb-1 flex w-full items-center gap-1.5 rounded-[10px] bg-white p-1 text-left " + (p.hidden ? "opacity-50" : "")}>
                  {p.media[0] ? <img src={p.media[0].url} alt="" className="h-8 w-7 shrink-0 rounded-[6px] object-cover" /> : <span className="h-8 w-7 shrink-0 rounded-[6px] bg-[#EFE7DD]" />}
                  <span className="min-w-0"><span className="block truncate text-[11px] text-lxink">{p.caption || "Photo"}</span><span className="block text-[10.5px] text-lxsoft">{timeOf(p.at)}</span></span>
                </button>
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Editor({ slug, name, circle, brand, post, close, saved }: { slug: string; name: string; circle: string; brand: string[]; post: PlanPost | null; close: () => void; saved: () => void }) {
  const future = post && !post.draft && +new Date(post.at) > Date.now()
  const [caption, setCaption] = useState(post?.caption ?? "")
  const [media, setMedia] = useState(post?.media ?? [])
  const [when, setWhen] = useState<"now" | "schedule" | "draft">(post?.draft ? "draft" : future ? "schedule" : post ? "schedule" : "now")
  const [date, setDate] = useState(post ? dayOf(post.at) : "")
  const [time, setTime] = useState(post ? new Date(post.at).toLocaleTimeString("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" }) : "09:00")
  const [pinned, setPinned] = useState(post?.pinned ?? false)
  const [look, setLook] = useState(cleanLook(post?.look))
  const { k: lk, bg: lbg } = parseLook(look)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const [slide, setSlide] = useState(0)

  async function addFiles(files: FileList | null) {
    if (!files?.length) return
    setBusy(true); setErr("")
    try {
      const next = [...media]
      for (const f of [...files].slice(0, 10 - next.length)) {
        const up = await mediaUploadUrl(slug, f.name, f.type)
        if (!up) throw new Error()
        const r = await fetch(up.url, { method: "PUT", headers: { "content-type": f.type }, body: f })
        if (!r.ok) throw new Error()
        next.push({ url: up.publicUrl, type: f.type.startsWith("video") ? "video" : "image" })
      }
      setMedia(next)
    } catch { setErr("That photo didn't upload. Please try again.") }
    setBusy(false)
  }
  async function save(how: typeof when) {
    setBusy(true); setErr("")
    const f = new FormData()
    if (post) f.set("id", post.id)
    f.set("caption", caption); f.set("media", JSON.stringify(media)); f.set("when", how); f.set("date", date); f.set("time", time)
    f.set("look", look)
    if (pinned) f.set("pinned", "on")
    const r = await planPost(f)
    setBusy(false)
    if (r.ok) saved(); else setErr(r.error ?? "That didn't save.")
  }
  const label = when === "schedule" ? (date ? `Schedule for ${new Date(`${date}T${time}`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} · ${new Date(`${date}T${time}`).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : "Schedule") : when === "draft" ? "Save draft" : post ? "Post it now" : "Post now"

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="h-full w-full max-w-[1080px] overflow-auto bg-[#E6E3DE] px-6 py-8 sm:px-10" role="dialog" aria-label={post ? "Edit post" : "Write a post"}>
        <div className="mb-6 flex items-center justify-between"><h2 className="m-0 font-lux text-[34px] font-normal text-lxink">{post ? "Edit post" : "Write a post"}</h2><button onClick={close} aria-label="Close" className="text-[28px] text-lxsoft hover:text-lxink">&times;</button></div>
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center gap-3">
              {media.map((m, i) => (
                <span key={m.url} className="relative h-[86px] w-[70px] overflow-hidden rounded-[14px]">
                  {m.type === "video" ? <video src={m.url} muted className="h-full w-full object-cover" /> : <img src={m.url} alt="" className="h-full w-full object-cover" />}
                  <button aria-label="Remove" onClick={() => setMedia(media.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-white/90 text-[12px]">&times;</button>
                </span>
              ))}
              {media.length < 10 && <label className="grid h-[86px] w-[70px] cursor-pointer place-items-center rounded-[14px] border border-dashed border-[#BDB8AF] text-[22px] text-lxsoft">+<input type="file" accept="image/*,video/*" multiple className="hidden" onChange={(e) => addFiles(e.target.files)} /></label>}
              <span className="text-[13px] text-lxsoft">Photos or a short video. Members swipe through them.</span>
            </div>
            <label className="block"><span className="text-[11px] uppercase tracking-[.2em] text-[#8a857d]">Your words</span>
              <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={5} placeholder="Write something for your members…" style={{ border: 0, borderBottom: "1px solid #CFCBC3", boxShadow: "none", borderRadius: 0 }} className="mt-2 block w-full resize-y border-0 border-b border-[#CFCBC3] bg-transparent pb-3 font-lux text-[22px] leading-snug text-lxink outline-none placeholder:text-[#A9A49B] focus:border-lxink" /></label>
            <div>
              <span className="text-[11px] uppercase tracking-[.2em] text-[#8a857d]">When</span>
              <div className="mt-3 flex flex-wrap gap-2">
                {(["now", "schedule", "draft"] as const).map((w) => <button key={w} onClick={() => setWhen(w)} className={"rounded-full px-5 py-2.5 text-[13.5px] " + (when === w ? "bg-lxink text-white" : "bg-[#F1EFEC] text-lxsoft")}>{w === "now" ? "Post now" : w === "schedule" ? "Schedule" : "Draft"}</button>)}
              </div>
              {when === "schedule" && (
                <div className="mt-4 flex gap-8">
                  <label className="text-[11px] text-lxsoft">Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 block border-0 border-b border-[#CFCBC3] bg-transparent py-1.5 text-[15px] text-lxink outline-none" /></label>
                  <label className="text-[11px] text-lxsoft">Time<input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="mt-1 block border-0 border-b border-[#CFCBC3] bg-transparent py-1.5 text-[15px] text-lxink outline-none" /></label>
                </div>
              )}
            </div>
            {!media.length && <div>
              <span className="text-[11px] uppercase tracking-[.2em] text-[#8a857d]">Look</span>
              <div className="mt-2 grid grid-cols-3 gap-2.5 sm:grid-cols-6">{LOOKS.map(([k, l]) => (
                <button key={k} type="button" onClick={() => setLook(lbg ? `${k}:${lbg}` : k)} className={"text-left " + (lk === k ? "" : "opacity-70 hover:opacity-100")}>
                  <span className={"block aspect-[4/5] overflow-hidden rounded-[12px] " + (lk === k ? "ring-2 ring-lxink ring-offset-2" : "ring-1 ring-[#E3DFD9]")}><WordsCard look={lbg ? `${k}:${lbg}` : k} text={SAMPLE[k]} /></span>
                  <span className="mt-1.5 block text-[12.5px] text-lxink">{l}</span>
                </button>))}</div>
              {brand.length > 0 && <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <span className="mr-1 text-[11px] uppercase tracking-[.2em] text-[#8a857d]">Background</span>
                <button type="button" onClick={() => setLook(lk)} className={"rounded-full px-3 py-1.5 text-[12.5px] " + (!lbg ? "bg-lxink text-white" : "bg-[#F1EFEC] text-lxink")}>As designed</button>
                {brand.map((c) => <button key={c} type="button" aria-label={`Background ${c}`} onClick={() => setLook(`${lk}:${c}`)} className={"h-8 w-8 rounded-full border border-[#D9D4CC] " + (lbg === c ? "ring-2 ring-lxink ring-offset-2" : "")} style={{ background: c }} />)}
              </div>}
            </div>}
            <label className="flex w-fit cursor-pointer items-center gap-3 text-[14px] text-lxink"><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="peer sr-only" /><span className={"relative inline-block h-6 w-11 rounded-full transition-colors " + (pinned ? "bg-lxink" : "bg-[#CFCBC3]")}><span className={"absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all " + (pinned ? "left-[22px]" : "left-0.5")} /></span>Pin to the top</label>
            {err && <p className="m-0 text-[13px] text-[#9A3B2E]">{err}</p>}
            <div className="flex items-center gap-4"><button disabled={busy} onClick={() => save(when)} className="bg-lxink px-7 py-3.5 text-[13.5px] text-white disabled:opacity-50">{busy ? "One moment…" : label}</button>{when !== "draft" && <button disabled={busy} onClick={() => save("draft")} className="text-[13.5px] text-lxsoft hover:text-lxink">Save as draft</button>}</div>
          </div>
          <div>
            <span className="text-[11px] uppercase tracking-[.2em] text-[#8a857d]">How members will see it</span>
            <div className="mt-3 rounded-[36px] bg-[#1F1E1C] p-3 shadow-[0_24px_60px_rgba(31,30,28,.18)]">
              <div className="overflow-hidden rounded-[28px] bg-[#FBFCF9] px-4 pb-6 pt-5">
                <p className="m-0 mb-3 font-lux text-[22px] text-lxink">{circle}</p>
                <div className={"relative aspect-[4/5] overflow-hidden rounded-[20px] " + (media.length ? "bg-[#1F1A14]" : "flex flex-col items-center justify-center gap-4 bg-[#EFE7DD] p-8 text-center")}>
                  {media.length ? (
                    <>
                      <div className="flex h-full snap-x snap-mandatory overflow-x-auto" onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
                        {media.map((m) => m.type === "video" ? <video key={m.url} src={m.url} muted className="h-full w-full shrink-0 snap-center object-cover" /> : <img key={m.url} src={m.url} alt="" className="h-full w-full shrink-0 snap-center object-cover" />)}
                      </div>
                      {media.length > 1 && <div className="absolute inset-x-0 top-3 flex justify-center gap-1">{media.map((_, i) => <i key={i} className={"h-1.5 w-1.5 rounded-full " + (i === slide ? "bg-white" : "bg-white/45")} />)}</div>}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-4 pb-4 pt-12 text-white">
                        <span className="flex items-center gap-2 text-[12.5px]"><span className="grid h-6 w-6 place-items-center rounded-full bg-white/90 font-lux text-[13px] text-lxink">{name[0]}</span>{name}<span className="text-[9px] tracking-[.2em] opacity-75">HOST</span></span>
                        {caption && <p className="m-0 mt-2 line-clamp-3 whitespace-pre-line font-lux text-[16px] leading-snug">{caption}</p>}
                      </div>
                    </>
                  ) : (
                    <>
                      <WordsCard look={look} text={caption || "Your words will appear here."} foot={<span className="flex items-center gap-2 text-[12.5px] text-lxink"><span className="grid h-6 w-6 place-items-center rounded-full bg-lxink font-lux text-[13px] text-white">{name[0]}</span>{name}</span>} />
                    </>
                  )}
                  {pinned && <em className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[11px] not-italic text-lxink">Pinned</em>}
                </div>
                <p className="m-0 mt-3 flex gap-4 text-[12px] text-lxsoft"><span>♡ Like</span><span>Comment</span><span>Save</span><span>Share ↗</span></p>
              </div>
            </div>
            <p className="m-0 mt-3 text-center text-[12.5px] text-lxsoft">{when === "schedule" && date ? "Goes out by itself at the time you picked" : when === "draft" ? "Only you can see drafts" : "Goes out the moment you post"}</p>
          </div>
        </div>
      </div>
    </div>
  )
}
