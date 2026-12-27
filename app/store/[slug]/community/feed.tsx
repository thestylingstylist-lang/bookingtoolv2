"use client"
import WordsCard, { LOOKS } from "./words-card"
import type React from "react"

import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import type { Post, Who } from "./data"
import { mediaUploadUrl, createPost, toggleLike, toggleSave, addComment, deletePost, rsvp } from "./actions"

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 60) return `${Math.max(1, m)}m`
  if (m < 1440) return `${Math.round(m / 60)}h`
  if (m < 10080) return `${Math.round(m / 1440)}d`
  return new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric" })
}

type Upcoming = { id: string; title: string; when: string; url: string | null; going?: boolean }

export default function Feed({ slug, posts, me, canPost, live, liveName, upcoming = [], circle = "The Circle", welcome = "", comments = true, group = null }: { group?: string | null; slug: string; storeName?: string; posts: Post[]; me: Who; canPost: boolean; live?: string | null; liveName?: string; upcoming?: Upcoming[]; circle?: string; welcome?: string; comments?: boolean }) {
  const [composing, setComposing] = useState(false)
  // The people sharing here, newest first, as a row of rings along the top.
  const people = [...new Map(posts.map((p) => [p.author.email, p.author])).values()].slice(0, 10)
  return (
    <div className="fd">
      {composing && (
        <div className="fd-sheet" onClick={(e) => e.target === e.currentTarget && setComposing(false)}>
          <div className="fd-sheet-in" role="dialog" aria-label="New post">
            <div className="fd-sheet-top"><b className="serif">Share something</b><button onClick={() => setComposing(false)} aria-label="Close">&times;</button></div>
            <Composer slug={slug} me={me} group={group} done={() => setComposing(false)} />
          </div>
        </div>
      )}
      <div className="fd-main">
        <div className="fd-head">
          <div><h1 className="serif">{circle}</h1>{welcome && <p className="fd-welcome serif">{welcome}</p>}</div>
          {canPost && <button className="fd-share" onClick={() => setComposing(true)}>+ Share something</button>}
        </div>
        {live && <a className="live fd-live-top" href={live} target="_blank" rel="noreferrer"><span><i />{liveName ?? "Live"} is live now</span><span className="dark">Join</span></a>}
        {people.length > 0 && (
          <div className="fd-people">{people.map((a) => <span key={a.email} className="fd-ring"><Avatar name={a.name} /><small>{a.name.split(" ")[0]}</small></span>)}</div>
        )}
        {posts.length === 0 ? (
          <p className="mute fd-empty">Nothing here yet. {canPost ? "Share the first post." : "Posts will appear here soon."}</p>
        ) : (
          <div className="fd-grid">{posts.map((p) => <PostCard key={p.id} slug={slug} p={p} me={me} comments={comments} />)}</div>
        )}
      </div>
      <aside className="fd-side">
        {live && (
          <a className="fd-livecard" href={live} target="_blank" rel="noreferrer">
            <span className="fd-dot">Live now</span>
            <b className="serif">{liveName ?? "Live"} is live</b>
            <span className="fd-join">Join</span>
          </a>
        )}
        <span className="k">Coming up</span>
        {upcoming.length === 0 ? <p className="mute" style={{ margin: "12px 0 0", fontSize: 13 }}>New sessions will show here.</p> : upcoming.map((u) => (
          <EventRow key={u.id} slug={slug} u={u} />
        ))}
      </aside>
      <style>{FD_CSS}</style>
    </div>
  )
}

function Avatar({ name }: { name: string }) {
  return <span className="cm-av" aria-hidden="true">{name.slice(0, 1)}</span>
}

function Composer({ slug, me, group, done }: { slug: string; me: Who; group: string | null; done: () => void }) {
  const router = useRouter()
  const [caption, setCaption] = useState("")
  const [look, setLook] = useState("luxe")
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  async function share() {
    setErr("")
    setBusy(true)
    try {
      const media: { url: string; type: "image" | "video" }[] = []
      for (const f of files.slice(0, 10)) {
        const up = await mediaUploadUrl(slug, f.name, f.type)
        if (!up) throw new Error("upload")
        const r = await fetch(up.url, { method: "PUT", headers: { "content-type": f.type }, body: f })
        if (!r.ok) throw new Error("upload")
        media.push({ url: up.publicUrl, type: f.type.startsWith("video") ? "video" : "image" })
      }
      const res = await createPost(slug, caption, media, look, group)
      if (!res.ok) throw new Error("post")
      setCaption("")
      setFiles([])
      done()
      router.refresh()
    } catch {
      setErr("That didn't post. Please try again.")
    }
    setBusy(false)
  }
  return (
    <section className="cm-compose">
      <div className="cm-head"><Avatar name={me.name} /><b>{me.name}</b></div>
      <textarea value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Share something with the community…" rows={3} aria-label="Caption" />
      {!files.length && caption.trim() && <div className="cm-looks">{LOOKS.map(([k, l]) => (
        <button key={k} type="button" onClick={() => setLook(k)} className={look === k ? "on" : ""} aria-pressed={look === k}>
          <span><WordsCard look={k} text={caption} /></span><small>{l}</small>
        </button>))}</div>}
      <div className="cm-row">
        <label className="cm-file">
          {files.length ? `${files.length} photo${files.length > 1 ? "s" : ""} or video${files.length > 1 ? "s" : ""}` : "Add photos or videos"}
          <input type="file" accept="image/*,video/*" multiple onChange={(e) => setFiles([...(e.target.files ?? [])])} />
        </label>
        <button className="btn" disabled={busy || (!caption.trim() && !files.length)} onClick={share}>{busy ? "Sharing…" : "Share"}</button>
      </div>
      {err && <p className="err">{err}</p>}
    </section>
  )
}

function EventRow({ slug, u }: { slug: string; u: Upcoming }) {
  const [going, setGoing] = useState(!!u.going)
  const [, start] = useTransition()
  return (
    <div className="fd-ev">
      <b className="serif">{u.title}</b><small>{u.when}</small>
      <span className="fd-ev-acts">
        <button className={going ? "on" : ""} onClick={() => { const on = !going; setGoing(on); start(() => rsvp(slug, u.id, on)) }}>{going ? "You\u2019re coming \u2713" : "I\u2019m coming"}</button>
        {u.url && going && <a href={u.url} target="_blank" rel="noreferrer">Join link</a>}
      </span>
    </div>
  )
}

function PostCard({ slug, p, me, comments = true }: { slug: string; p: Post; me: Who; comments?: boolean }) {
  const router = useRouter()
  const [liked, setLiked] = useState(p.liked)
  const [saved, setSaved] = useState(p.saved)
  const [comment, setComment] = useState("")
  const [writing, setWriting] = useState(false)
  const [, start] = useTransition()
  const [slide, setSlide] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const like = () => { const on = !liked; setLiked(on); start(() => toggleLike(slug, p.id, on)) }
  const save = () => { const on = !saved; setSaved(on); start(() => toggleSave(slug, p.id, on)) }
  const share = async () => {
    const url = `${location.origin}/store/${slug}/community#${p.id}`
    try { if (navigator.share) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); alert("Link copied") } } catch {}
  }
  const send = (e: React.FormEvent) => { e.preventDefault(); const t = comment; setComment(""); setWriting(false); start(async () => { await addComment(slug, p.id, t); router.refresh() }) }
  const who = (
    <span className="fd-who"><Avatar name={p.author.name} /><span>{p.author.name}</span>{p.author.role && <em>{p.author.role}</em>}</span>
  )
  return (
    <article className="fd-post" id={p.id}>
      <div className={`fd-card${p.media.length ? "" : " words"}`}>
        {p.media.length > 0 ? (
          <>
            <div className="fd-track" ref={track} onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
              {p.media.map((m, i) => m.type === "video"
                ? <video key={i} src={m.url} controls playsInline preload="metadata" />
                : <img key={i} src={m.url} alt="" loading="lazy" />)}
            </div>
            {p.media.length > 1 && <div className="fd-dots">{p.media.map((_, i) => <i key={i} className={i === slide ? "on" : ""} />)}</div>}
            <div className="fd-ov">{who}{p.caption && <p className="serif">{p.caption}</p>}</div>
          </>
        ) : (
          <>
            <WordsCard text={p.caption ?? ""} foot={who} look={p.look} />
          </>
        )}
        {(me.isOwner || me.email === p.author.email) && <button className="fd-del" onClick={() => confirm("Delete this post?") && start(async () => { await deletePost(slug, p.id); router.refresh() })} aria-label="Delete post">&times;</button>}
      </div>
      <div className="fd-acts">
        <button onClick={like} aria-pressed={liked}><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 4 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3.3 0 5.7 3.1 4.5 6.6-1.7 4.8-9.2 9.4-9.2 9.4Z" fill={liked ? "#B5553F" : "none"} stroke={liked ? "#B5553F" : "currentColor"} strokeWidth="1.6" /></svg>{liked ? "Liked" : "Like"}</button>
        {comments && <button onClick={() => { setWriting(!writing); setTimeout(() => (document.querySelector(`#c-${p.id} input`) as HTMLInputElement | null)?.focus(), 30) }}>Comment</button>}
        <button onClick={save} aria-pressed={saved}>{saved ? "Saved" : "Save"}</button>
        <button onClick={share}>Share &#8599;</button>
      </div>
      {p.comments.length > 0 && <div className="fd-comments">{p.comments.map((c) => <p key={c.id}><b>{c.name}</b> {c.body}</p>)}</div>}
      {comments && writing && <form className="fd-add" id={`c-${p.id}`} onSubmit={send}>
        <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment…" aria-label="Add a comment" />
        {comment.trim() && <button>Post</button>}
      </form>}
      <p className="fd-when">{ago(p.created_at)}</p>
    </article>
  )
}

const FD_CSS = String.raw`
.fd{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:46px}
.fd-head{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:22px}
.fd-head h1{font-size:clamp(36px,3.6vw,48px);line-height:1;margin:0}
.fd-share{border:0;background:var(--ink);color:#fff;border-radius:999px;padding:12px 22px;font:500 11px Jost,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;cursor:pointer}
.fd .fd-live-top{display:none}
.fd-people{display:flex;gap:24px;overflow-x:auto;padding:4px 4px 6px;margin-bottom:26px;scrollbar-width:none}
.fd-ring{display:flex;flex-direction:column;align-items:center;gap:7px;font-size:11.5px;color:#5d5953;flex:none}
.fd-ring .cm-av{width:56px;height:56px;font-size:24px;outline:1.5px solid #C9A98F;outline-offset:3px}
.cm-av{flex:none;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:#22201D;color:#FBFCF9;font:400 15px "Cormorant Garamond",Georgia,serif}
.fd-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:30px 22px;align-items:start}
.fd-card{position:relative;border-radius:22px;overflow:hidden;aspect-ratio:4/5;background:#1F1A14}
.fd-card.words{background:#FBF9F5;border:1px solid #E3DFD9}
.fd-quote{margin:0;font-style:italic;font-size:clamp(20px,1.8vw,26px);line-height:1.3;color:var(--ink);white-space:pre-line;display:-webkit-box;-webkit-line-clamp:9;-webkit-box-orient:vertical;overflow:hidden}
.fd-track{display:flex;height:100%;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.fd-track::-webkit-scrollbar{display:none}
.fd-track>*{flex:0 0 100%;width:100%;height:100%;object-fit:cover;scroll-snap-align:center;display:block}
.fd-dots{position:absolute;top:12px;left:0;right:0;display:flex;justify-content:center;gap:5px}
.fd-dots i{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,.45)}
.fd-dots i.on{background:#fff}
.fd-ov{position:absolute;left:0;right:0;bottom:0;padding:40px 18px 16px;background:linear-gradient(transparent,rgba(20,16,12,.6));color:#fff;pointer-events:none}
.fd-ov p{margin:8px 0 0;font-size:17px;line-height:1.3;white-space:pre-line;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.fd-who{display:inline-flex;align-items:center;gap:9px;font-size:13px}
.fd-who em{font-style:normal;font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;opacity:.75}
.fd-ov .cm-av{background:rgba(255,255,255,.92);color:#22201D}
.fd-del{position:absolute;top:10px;right:10px;width:30px;height:30px;border-radius:50%;border:0;background:rgba(255,255,255,.85);color:#22201D;font-size:18px;line-height:1;cursor:pointer;opacity:0;transition:opacity .2s}
.fd-card:hover .fd-del,.fd-del:focus{opacity:1}
.fd-acts{display:flex;gap:16px;padding:10px 4px 0;flex-wrap:wrap}
.fd-acts button{display:inline-flex;align-items:center;gap:5px;background:none;border:0;padding:4px 0;color:var(--mute);font:400 12.5px Jost,system-ui,sans-serif;cursor:pointer}
.fd-acts button:hover,.fd-acts button[aria-pressed=true]{color:var(--ink)}
.fd-comments{padding:6px 4px 0}
.fd-comments p{margin:6px 0 0;font-size:13.5px;line-height:1.45;white-space:pre-line}
.fd-comments b{font-weight:500;margin-right:4px}
.fd-add{display:flex;gap:8px;padding:8px 4px 0}
.fd-add input{flex:1;border:0;border-bottom:1px solid #CFCBC3;background:none;padding:8px 0;font:400 14px Jost,system-ui,sans-serif;outline:none}
.fd-add input:focus{border-bottom-color:var(--ink)}
.fd-add button{background:none;border:0;color:var(--ink);font:500 12px Jost,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;cursor:pointer}
.fd-when{margin:6px 4px 0;font-size:11px;color:#A39E95}
.fd-empty{padding:40px 0}
.fd-side{padding-top:6px}
.mb .fd-livecard{display:flex;flex-direction:column;align-items:flex-start;gap:6px;border-radius:22px;background:#22201D;color:#fff;padding:22px;margin-bottom:28px}
.fd-dot{font-size:10px;letter-spacing:.2em;text-transform:uppercase}
.fd-dot:before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#E07A62;margin-right:8px;animation:mbp 1.6s infinite}
.fd-livecard b{font-size:24px}
.fd-join{margin-top:8px;background:#fff;color:#22201D;border-radius:999px;padding:8px 18px;font-size:11px;letter-spacing:.2em;text-transform:uppercase}
.fd-ev{display:block;border-top:1px solid var(--line);padding:14px 0;margin-top:12px}
.fd-ev+.fd-ev{margin-top:0}
.fd-ev b{display:block;font-size:20px}
.fd-ev small{color:var(--mute);font-size:12.5px;display:block}
.fd-ev-acts{display:flex;gap:12px;align-items:center;margin-top:8px}
.fd-ev-acts button{border:1px solid var(--ink);background:none;color:var(--ink);border-radius:999px;padding:6px 14px;font:400 11.5px Jost,system-ui,sans-serif;cursor:pointer}
.fd-ev-acts button.on{background:var(--ink);color:#fff}
.fd-ev-acts a{font-size:12px;border-bottom:1px solid var(--ink)}
.fd-welcome{margin:8px 0 0;font-style:italic;font-size:18px;color:var(--mute)}
.fd-sheet{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;background:rgba(24,20,16,.45);padding:16px}
.fd-sheet-in{width:min(560px,100%);max-height:90vh;overflow:auto;background:#FBFCF9;border-radius:22px}
.fd-sheet-top{display:flex;justify-content:space-between;align-items:center;padding:14px 20px;border-bottom:1px solid var(--line)}
.fd-sheet-top b{font-size:22px}
.fd-sheet-top button{width:40px;height:40px;background:none;border:0;font-size:26px;cursor:pointer}
.cm-compose{padding:18px 20px 22px}
.cm-head{display:flex;align-items:center;gap:10px}
.cm-looks{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;margin-top:16px}.cm-looks button{border:0;background:none;padding:0;text-align:left;cursor:pointer;opacity:.7}.cm-looks button.on{opacity:1}.cm-looks span{display:block;aspect-ratio:4/5;border-radius:10px;overflow:hidden;border:1px solid #E3DFD9}.cm-looks button.on span{outline:2px solid var(--ink);outline-offset:2px}.cm-looks small{display:block;margin-top:6px;font-size:12px}
.cm-compose textarea{width:100%;margin-top:14px;border:0;border-bottom:1px solid #CFCBC3;background:transparent;padding:10px 0;font:400 20px/1.4 "Cormorant Garamond",Georgia,serif;resize:vertical;outline:none}
.cm-row{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:16px}
.cm-file{position:relative;cursor:pointer;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--mute);padding:10px 0}
.cm-file input{position:absolute;inset:0;opacity:0;cursor:pointer}
.cm-compose .btn{border:0;background:var(--ink);color:#fff;border-radius:999px;padding:12px 24px;font:500 11px Jost,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;cursor:pointer}
.cm-compose .btn:disabled{opacity:.45}
.cm-compose .err{color:#9A3B2E;font-size:13px}
@media (max-width:1200px){.fd{grid-template-columns:1fr}.fd-side{display:none}.fd .fd-live-top{display:flex}}
@media (max-width:1000px){.fd-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:560px){.fd-grid{grid-template-columns:1fr}.fd-head h1{font-size:34px}}
`
