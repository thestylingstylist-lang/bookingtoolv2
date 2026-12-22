"use client"
import type React from "react"

import { useRef, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import type { Post, Who } from "./data"
import { mediaUploadUrl, createPost, toggleLike, toggleSave, addComment, deletePost } from "./actions"

const ago = (iso: string) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 60) return `${Math.max(1, m)}m`
  if (m < 1440) return `${Math.round(m / 60)}h`
  if (m < 10080) return `${Math.round(m / 1440)}d`
  return new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric" })
}

export default function Feed({ slug, storeName, posts, me, canPost, live }: { slug: string; storeName: string; posts: Post[]; me: Who; canPost: boolean; live?: string | null }) {
  const [composing, setComposing] = useState(false)
  const [view, setView] = useState<"feed" | "grid">("feed")
  const open = (id: string) => { setView("feed"); setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 30) }
  return (
    <main className="cm">
      {composing && (
        <div className="cm-sheet" onClick={(e) => e.target === e.currentTarget && setComposing(false)}>
          <div className="cm-sheet-in" role="dialog" aria-label="New post">
            <div className="cm-sheet-top"><b>New post</b><button onClick={() => setComposing(false)} aria-label="Close">×</button></div>
            <Composer slug={slug} me={me} done={() => setComposing(false)} />
          </div>
        </div>
      )}
      <nav className="cm-bar" aria-label="Community">
        <a href="#top" aria-label="Feed"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M3.5 10.5 12 3.5l8.5 7V20a.5.5 0 0 1-.5.5h-5v-6h-6v6H4a.5.5 0 0 1-.5-.5Z" fill="currentColor" /></svg></a>
        {canPost && <button className="cm-plus" onClick={() => setComposing(true)} aria-label="New post"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><path d="M12 8v8M8 12h8" strokeLinecap="round" /></svg></button>}
        <a href={`/store/${slug}/members`} aria-label="Members' area"><Avatar name={me.name} /></a>
      </nav>
      <div className="cm-col" id="top">
        {live && <a className="cm-live" href={live} target="_blank" rel="noreferrer"><span><i aria-hidden="true" />Live now</span><b>Join</b></a>}
        {posts.length === 0 && <p className="cm-empty">Nothing here yet. {canPost ? "Share the first post." : "Posts will appear here soon."}</p>}
        {posts.length > 0 && (
          <div className="cm-views" role="tablist" aria-label="View">
            <button role="tab" aria-selected={view === "feed"} aria-label="Feed" onClick={() => setView("feed")}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="4" y="3.5" width="16" height="11" rx="1" /><path d="M4 18.5h16M4 21h10" /></svg></button>
            <button role="tab" aria-selected={view === "grid"} aria-label="Grid" onClick={() => setView("grid")}><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M3.5 3.5h17v17h-17ZM9.17 3.5v17M14.83 3.5v17M3.5 9.17h17M3.5 14.83h17" /></svg></button>
          </div>
        )}
        {view === "grid" ? (
          <div className="cm-grid">
            {(() => {
              // Photos sit three to a row; a words-only post runs across the full width between rows.
              const pics = posts.filter((p) => p.media.length > 0), words = posts.filter((p) => p.media.length === 0)
              const out: React.ReactNode[] = []
              for (let i = 0, w = 0; i < pics.length || w < words.length; i += 3, w++) {
                pics.slice(i, i + 3).forEach((p) => out.push(
                  <button key={p.id} onClick={() => open(p.id)} aria-label={p.caption || "Open post"}>
                    {p.media[0].type === "video" ? <video src={p.media[0].url} muted playsInline preload="metadata" /> : <img src={p.media[0].url} alt="" loading="lazy" />}
                    {p.media.length > 1 && <i aria-hidden="true">❏</i>}
                  </button>))
                const t = words[w]
                if (t) out.push(<button key={t.id} className="cm-band" onClick={() => open(t.id)}><span>{t.caption}</span><em>{t.author.name}</em></button>)
              }
              return out
            })()}
          </div>
        ) : posts.map((p) => <PostCard key={p.id} slug={slug} p={p} me={me} />)}
      </div>
      <aside className="cm-side">
        {canPost && <button className="btn" onClick={() => setComposing(true)}>+ New post</button>}
        <div className="cm-card">
          <div className="cm-head"><Avatar name={me.name} /><div><b>{me.name}</b>{me.role && <span className="cm-badges"><span className="tag role">{me.role}</span>{me.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</span>}</div></div>
        </div>
        <div className="cm-card">
          <p className="cap">The community</p>
          <h2>{storeName}</h2>
          <p>A quiet place for this community. Only members see what&rsquo;s shared here.</p>
          <p className="cm-links"><a href={`/store/${slug}/members`}>Members&rsquo; area</a><a href={`/store/${slug}`}>Visit the store</a></p>
        </div>
      </aside>
      <style>{CM_CSS}</style>
    </main>
  )
}

function Avatar({ name }: { name: string }) {
  return <span className="cm-av" aria-hidden="true">{name.slice(0, 1)}</span>
}

function Composer({ slug, me, done }: { slug: string; me: Who; done: () => void }) {
  const router = useRouter()
  const [caption, setCaption] = useState("")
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
      const res = await createPost(slug, caption, media)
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

function PostCard({ slug, p, me }: { slug: string; p: Post; me: Who }) {
  const router = useRouter()
  const [liked, setLiked] = useState(p.liked)
  const [likes, setLikes] = useState(p.likes)
  const [saved, setSaved] = useState(p.saved)
  const [comment, setComment] = useState("")
  const [writing, setWriting] = useState(false)
  const [, start] = useTransition()
  const [slide, setSlide] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const like = () => { const on = !liked; setLiked(on); setLikes((n) => n + (on ? 1 : -1)); start(() => toggleLike(slug, p.id, on)) }
  const save = () => { const on = !saved; setSaved(on); start(() => toggleSave(slug, p.id, on)) }
  const share = async () => {
    const url = `${location.origin}/store/${slug}/community#${p.id}`
    try { if (navigator.share) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); alert("Link copied") } } catch {}
  }
  const send = (e: React.FormEvent) => { e.preventDefault(); const t = comment; setComment(""); setWriting(false); start(async () => { await addComment(slug, p.id, t); router.refresh() }) }
  return (
    <article className="cm-post" id={p.id}>
      <div className="cm-head">
        <Avatar name={p.author.name} />
        <div>
          <b>{p.author.name}</b>
          {(p.author.role || p.author.tags.length > 0) && <span className="cm-badges">{p.author.role && <span className="tag role">{p.author.role}</span>}{p.author.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</span>}
        </div>
        {(me.isOwner || me.email === p.author.email) && <button className="cm-del" onClick={() => confirm("Delete this post?") && start(async () => { await deletePost(slug, p.id); router.refresh() })}>Delete</button>}
      </div>
      {p.media.length === 0 && p.caption && (
        <div className="cm-words"><p>{p.caption}</p><span>{p.author.name}</span></div>
      )}
      {p.media.length > 0 && (
        <div className="cm-media">
          <div className="cm-track" ref={track} onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
            {p.media.map((m, i) => m.type === "video"
              ? <video key={i} src={m.url} controls playsInline preload="metadata" />
              : <img key={i} src={m.url} alt="" loading="lazy" />)}
          </div>
          {p.media.length > 1 && <div className="cm-dots">{p.media.map((_, i) => <i key={i} className={i === slide ? "on" : ""} />)}</div>}
        </div>
      )}
      <div className="cm-acts">
        <button onClick={like} aria-label={liked ? "Unlike" : "Like"} aria-pressed={liked}><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 4 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3.3 0 5.7 3.1 4.5 6.6-1.7 4.8-9.2 9.4-9.2 9.4Z" fill={liked ? "#B4574A" : "none"} stroke={liked ? "#B4574A" : "currentColor"} strokeWidth="1.5" /></svg></button>
        <a href={`#c-${p.id}`} aria-label="Comment" onClick={(e) => { e.preventDefault(); setWriting(true); setTimeout(() => (document.querySelector(`#c-${p.id} input`) as HTMLInputElement | null)?.focus(), 30) }}><svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20l1.2-4A8.5 8.5 0 1 1 20.5 11.5Z" /></svg></a>
        <button onClick={share} aria-label="Share"><svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21.5 3 10 14.5M21.5 3l-7 18-4.5-6.5L3 10Z" strokeLinejoin="round" /></svg></button>
        <button onClick={save} aria-label={saved ? "Unsave" : "Save"} aria-pressed={saved} className="cm-save"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.5-6 4.5Z" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg></button>
      </div>
      {p.caption && p.media.length > 0 && <p className="cm-cap"><b>{p.author.name}</b> {p.caption}</p>}
      <p className="cm-when">{ago(p.created_at)}</p>
      {p.comments.length > 0 && <div className="cm-comments">{p.commentCount > p.comments.length && <p className="cm-when">View all {p.commentCount} comments</p>}{p.comments.map((c) => <p key={c.id}><b>{c.name}</b> {c.body}</p>)}</div>}
      {writing && <form className="cm-add" id={`c-${p.id}`} onSubmit={send}>
        <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment…" aria-label="Add a comment" />
        {comment.trim() && <button>Post</button>}
      </form>}
    </article>
  )
}

const CM_CSS = String.raw`
.st .cm{display:grid;grid-template-columns:minmax(0,1fr);gap:40px;max-width:1240px;margin:0 auto;padding:110px max(3vw,0px) 80px}
@media(min-width:1000px){.st .cm{grid-template-columns:minmax(0,1fr) 340px;padding-left:max(4vw,32px);padding-right:max(4vw,32px)}}
.st .cm-col{min-width:0;width:100%;max-width:820px;justify-self:center}
.st .cm-side{display:none}
@media(min-width:1000px){.st .cm-side{display:flex;flex-direction:column;gap:20px;position:sticky;top:104px;align-self:start}}
.st .cm-card{padding:4px 0 22px;border-bottom:1px solid var(--line)}
.st .cm-card .cm-head{padding:0}
.st .cm-card h2{margin:6px 0 8px;font:400 26px var(--serif)}
.st .cm-card p{margin:0;font-size:17px;line-height:1.5;color:var(--soft)}
.st .cm-links{display:flex;gap:18px;margin-top:14px!important}
.st .cm-links a{font:400 11px var(--sans);letter-spacing:.2em;text-transform:uppercase;color:var(--ink)}
.st .cm-track>*{max-height:82vh}
.st .cm-bar{position:fixed;left:0;right:0;bottom:0;z-index:40;display:flex;justify-content:space-around;align-items:center;height:64px;padding-bottom:env(safe-area-inset-bottom);background:rgba(251,247,240,.96);backdrop-filter:blur(10px);border-top:1px solid var(--line)}
.st .cm-bar a,.st .cm-bar button{display:grid;place-items:center;width:56px;height:56px;background:none;border:0;color:var(--ink);cursor:pointer}
.st .cm-bar .cm-av{width:30px;height:30px;font-size:15px}
@media(min-width:1000px){.st .cm-bar{display:none}}
.st .cm-sheet{position:fixed;inset:0;z-index:60;display:flex;align-items:flex-end;justify-content:center;background:rgba(40,33,26,.35)}
@media(min-width:700px){.st .cm-sheet{align-items:center}}
.st .cm-sheet-in{width:min(640px,100%);max-height:90vh;overflow:auto;background:#FBF7F0}
.st .cm-sheet-top{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--line)}
.st .cm-sheet-top b{font:400 20px var(--serif)}
.st .cm-sheet-top button{width:44px;height:44px;background:none;border:0;font-size:28px;cursor:pointer}
.st .cm-sheet .cm-compose{margin:0;border:0}
.st .cm-side .btn{width:100%}
.st .cm-views{display:flex;justify-content:center;gap:48px;border-bottom:1px solid var(--line);margin-bottom:24px}
.st .cm-views button{display:grid;place-items:center;width:56px;height:48px;background:none;border:0;border-bottom:1.5px solid transparent;color:var(--soft);cursor:pointer;margin-bottom:-1px}
.st .cm-views button[aria-selected="true"]{color:var(--ink);border-bottom-color:var(--ink)}
.st .cm-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.st .cm-grid button{position:relative;aspect-ratio:4/5;padding:0;border:0;background:#E9E0D2;cursor:pointer;overflow:hidden}
.st .cm-grid img,.st .cm-grid video{width:100%;height:100%;object-fit:cover;display:block;transition:opacity .3s}
.st .cm-grid button:hover img{opacity:.88}
.st .cm-grid span{display:grid;place-items:center;height:100%;padding:12px;font:400 15px/1.4 var(--body);color:var(--ink)}
.st .cm-grid i{position:absolute;top:8px;right:10px;color:#fff;font-style:normal;text-shadow:0 1px 4px rgba(0,0,0,.4)}
.st .cm-words{aspect-ratio:4/5;max-height:82vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:12% 12%;background:#EFE6DA;text-align:center}
.st .cm-words p{margin:0;font:italic 400 clamp(24px,3.2vw,34px)/1.35 var(--serif);color:var(--ink);white-space:pre-line}
.st .cm-words span{font:400 clamp(26px,3vw,34px) var(--script);color:var(--rose)}
.st .cm-grid .cm-gw{display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden;place-items:unset;align-content:center;height:100%;padding:14%;background:#EFE6DA;font:italic 400 clamp(11px,1.4vw,16px)/1.35 var(--serif);text-align:center}
.st .cm-grid .cm-band{grid-column:1/-1;aspect-ratio:auto;background:none;display:flex;flex-direction:column;align-items:center;gap:10px;padding:clamp(28px,5vw,48px) 12%;text-align:center}
.st .cm-grid .cm-band span{display:block;height:auto;padding:0;font:italic 400 clamp(20px,2.6vw,28px)/1.35 var(--serif);color:var(--ink)}
.st .cm-grid .cm-band em{font:400 clamp(22px,2.4vw,28px) var(--script);font-style:normal;color:var(--rose)}
.st .cm-live{display:flex;align-items:center;justify-content:space-between;padding:16px 2px;margin-bottom:8px;border-bottom:1px solid var(--line);color:var(--ink);text-decoration:none}
.st .cm-live span{display:flex;align-items:center;gap:10px;font:italic 400 22px var(--serif)}
.st .cm-live i{width:8px;height:8px;border-radius:50%;background:#B3423A;animation:cmpulse 1.6s ease-in-out infinite}
.st .cm-live b{font:500 12px var(--sans);letter-spacing:.2em;text-transform:uppercase;border-bottom:1px solid currentColor;padding-bottom:2px}
@keyframes cmpulse{50%{opacity:.35}}
@media(prefers-reduced-motion:reduce){.st .cm-live i{animation:none}}
@media(max-width:520px){.st .cm-live{padding-left:16px;padding-right:16px}}
.st .cm-empty{text-align:center;color:var(--soft);padding:40px 20px}
.st .cm-post{padding-bottom:28px;margin-bottom:28px;border-bottom:1px solid var(--line)}
.st .cm-compose{background:#FBF7F0}
.st .cm-compose{padding:16px}
.st .cm-compose textarea{width:100%;margin-top:12px;border:1px solid var(--line);background:#fff;padding:12px;font:400 18px/1.5 var(--body);resize:vertical}
.st .cm-row{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:10px}
.st .cm-file{position:relative;cursor:pointer;font:400 11px var(--sans);letter-spacing:.2em;text-transform:uppercase;color:var(--soft);padding:12px 0}
.st .cm-file input{position:absolute;inset:0;opacity:0;cursor:pointer}
.st .cm-row .btn{min-height:44px;padding:0 24px}
.st .cm-head{display:flex;align-items:center;gap:12px;padding:0 0 14px}
.st .cm-compose .cm-head{padding:0}
.st .cm-head b{font:400 17px var(--serif)}
.st .cm-av{flex:0 0 auto;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--ink);color:var(--cream);font:400 20px var(--script);box-shadow:0 0 0 2px #FBF7F0,0 0 0 3.5px var(--peach,#E9B48C)}
.st .cm-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.st .cm-badges .tag{padding:2px 9px;font-size:9px}
.st .cm-del{margin-left:auto;background:none;border:0;color:var(--soft);font:400 11px var(--sans);letter-spacing:.14em;text-transform:uppercase;cursor:pointer;min-height:44px}
.st .cm-media{position:relative}
.st .cm-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.st .cm-track::-webkit-scrollbar{display:none}
.st .cm-track>*{flex:0 0 100%;width:100%;aspect-ratio:4/5;object-fit:cover;scroll-snap-align:center;display:block;background:#1F1A14}
.st .cm-dots{display:flex;justify-content:center;gap:5px;padding:10px 0 0}
.st .cm-dots i{width:6px;height:6px;border-radius:50%;background:rgba(59,51,43,.22)}
.st .cm-dots i.on{background:#5B6BD8}
.st .cm-acts{display:flex;align-items:center;gap:16px;padding:10px 0 0;margin-left:-4px}
.st .cm-acts button,.st .cm-acts a{display:inline-flex;align-items:center;gap:6px;min-height:44px;background:none;border:0;padding:0 4px;color:var(--ink);cursor:pointer;text-decoration:none;font:500 15px var(--sans)}
.st .cm-save{margin-left:auto}
.st .cm-cap,.st .cm-comments p{margin:6px 0 0;font-size:18px;line-height:1.45}
.st .cm-cap b,.st .cm-comments b{font:500 15px var(--sans);margin-right:4px}
.st .cm-when{margin:8px 0 0;font:400 12px var(--sans);color:var(--soft)}
.st .cm-add{display:flex;gap:8px;padding:10px 0 0}
.st .cm-add input{flex:1;border:0;border-bottom:1px solid var(--line);background:none;padding:10px 0;font:400 16px var(--body);outline:none}
.st .cm-add input:focus{border-bottom-color:var(--ink)}
.st .cm-add button{background:none;border:0;color:#5B6BD8;font:500 14px var(--sans);cursor:pointer}
@media(max-width:999px){.st .cm{padding-bottom:96px}}
@media(max-width:520px){.st .cm{padding-top:76px;gap:0}.st .cm-head,.st .cm-acts,.st .cm-cap,.st .cm-comments p,.st .cm-when,.st .cm-add{padding-left:16px;padding-right:16px;margin-left:0}}
`
