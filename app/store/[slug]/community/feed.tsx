"use client"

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

export default function Feed({ slug, storeName, posts, me, canPost }: { slug: string; storeName: string; posts: Post[]; me: Who; canPost: boolean }) {
  return (
    <main className="cm">
      <div className="cm-col">
        {canPost && <Composer slug={slug} me={me} />}
        {posts.length === 0 && <p className="cm-empty">Nothing here yet. {canPost ? "Share the first post." : "Posts will appear here soon."}</p>}
        {posts.map((p) => <PostCard key={p.id} slug={slug} p={p} me={me} />)}
      </div>
      <aside className="cm-side">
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

function Composer({ slug, me }: { slug: string; me: Who }) {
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
  const [, start] = useTransition()
  const [slide, setSlide] = useState(0)
  const track = useRef<HTMLDivElement>(null)
  const like = () => { const on = !liked; setLiked(on); setLikes((n) => n + (on ? 1 : -1)); start(() => toggleLike(slug, p.id, on)) }
  const save = () => { const on = !saved; setSaved(on); start(() => toggleSave(slug, p.id, on)) }
  const share = async () => {
    const url = `${location.origin}/store/${slug}/community#${p.id}`
    try { if (navigator.share) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); alert("Link copied") } } catch {}
  }
  const send = (e: React.FormEvent) => { e.preventDefault(); const t = comment; setComment(""); start(async () => { await addComment(slug, p.id, t); router.refresh() }) }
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
        <button onClick={like} aria-label={liked ? "Unlike" : "Like"} aria-pressed={liked}><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 4 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 3.3 0 5.7 3.1 4.5 6.6-1.7 4.8-9.2 9.4-9.2 9.4Z" fill={liked ? "#B4574A" : "none"} stroke={liked ? "#B4574A" : "currentColor"} strokeWidth="1.5" /></svg>{likes > 0 && <span>{likes}</span>}</button>
        <a href={`#c-${p.id}`} aria-label="Comment"><svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M20.5 11.5a8.5 8.5 0 0 1-12.6 7.4L3.5 20l1.2-4A8.5 8.5 0 1 1 20.5 11.5Z" /></svg>{p.commentCount > 0 && <span>{p.commentCount}</span>}</a>
        <button onClick={share} aria-label="Share"><svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21.5 3 10 14.5M21.5 3l-7 18-4.5-6.5L3 10Z" strokeLinejoin="round" /></svg></button>
        <button onClick={save} aria-label={saved ? "Unsave" : "Save"} aria-pressed={saved} className="cm-save"><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.5-6 4.5Z" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg></button>
      </div>
      {p.caption && <p className="cm-cap"><b>{p.author.name}</b> {p.caption}</p>}
      <p className="cm-when">{ago(p.created_at)}</p>
      {p.comments.length > 0 && <div className="cm-comments">{p.commentCount > p.comments.length && <p className="cm-when">View all {p.commentCount} comments</p>}{p.comments.map((c) => <p key={c.id}><b>{c.name}</b> {c.body}</p>)}</div>}
      <form className="cm-add" id={`c-${p.id}`} onSubmit={send}>
        <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment…" aria-label="Add a comment" />
        {comment.trim() && <button>Post</button>}
      </form>
    </article>
  )
}

const CM_CSS = String.raw`
.st .cm{display:grid;grid-template-columns:minmax(0,1fr);gap:40px;max-width:1240px;margin:0 auto;padding:110px max(3vw,0px) 80px}
@media(min-width:1000px){.st .cm{grid-template-columns:minmax(0,1fr) 340px;padding-left:max(4vw,32px);padding-right:max(4vw,32px)}}
.st .cm-col{min-width:0;width:100%;max-width:820px;justify-self:center}
.st .cm-side{display:none}
@media(min-width:1000px){.st .cm-side{display:flex;flex-direction:column;gap:20px;position:sticky;top:104px;align-self:start}}
.st .cm-card{background:#FBF7F0;border:1px solid var(--line);padding:20px}
.st .cm-card .cm-head{padding:0}
.st .cm-card h2{margin:6px 0 8px;font:400 26px var(--serif)}
.st .cm-card p{margin:0;font-size:17px;line-height:1.5;color:var(--soft)}
.st .cm-links{display:flex;gap:18px;margin-top:14px!important}
.st .cm-links a{font:400 11px var(--sans);letter-spacing:.2em;text-transform:uppercase;color:var(--ink)}
.st .cm-track>*{max-height:82vh}
.st .cm-empty{text-align:center;color:var(--soft);padding:40px 20px}
.st .cm-compose,.st .cm-post{background:#FBF7F0;border-bottom:1px solid var(--line);margin-bottom:22px}
.st .cm-compose{padding:16px}
.st .cm-compose textarea{width:100%;margin-top:12px;border:1px solid var(--line);background:#fff;padding:12px;font:400 18px/1.5 var(--body);resize:vertical}
.st .cm-row{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:10px}
.st .cm-file{position:relative;cursor:pointer;font:400 11px var(--sans);letter-spacing:.2em;text-transform:uppercase;color:var(--soft);padding:12px 0}
.st .cm-file input{position:absolute;inset:0;opacity:0;cursor:pointer}
.st .cm-row .btn{min-height:44px;padding:0 24px}
.st .cm-head{display:flex;align-items:center;gap:12px;padding:12px 14px}
.st .cm-compose .cm-head{padding:0}
.st .cm-head b{font:400 17px var(--serif)}
.st .cm-av{flex:0 0 auto;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--ink);color:var(--cream);font:400 20px var(--script);box-shadow:0 0 0 2px #FBF7F0,0 0 0 3.5px var(--peach,#E9B48C)}
.st .cm-badges{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.st .cm-badges .tag{padding:2px 9px;font-size:9px}
.st .cm-del{margin-left:auto;background:none;border:0;color:var(--soft);font:400 11px var(--sans);letter-spacing:.14em;text-transform:uppercase;cursor:pointer;min-height:44px}
.st .cm-media{position:relative;background:#E9E0D2}
.st .cm-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.st .cm-track::-webkit-scrollbar{display:none}
.st .cm-track>*{flex:0 0 100%;width:100%;aspect-ratio:4/5;object-fit:cover;scroll-snap-align:center;display:block;background:#1F1A14}
.st .cm-dots{display:flex;justify-content:center;gap:5px;padding:10px 0 0}
.st .cm-dots i{width:6px;height:6px;border-radius:50%;background:rgba(59,51,43,.22)}
.st .cm-dots i.on{background:#5B6BD8}
.st .cm-acts{display:flex;align-items:center;gap:16px;padding:8px 10px 0}
.st .cm-acts button,.st .cm-acts a{display:inline-flex;align-items:center;gap:6px;min-height:44px;background:none;border:0;padding:0 4px;color:var(--ink);cursor:pointer;text-decoration:none;font:500 15px var(--sans)}
.st .cm-save{margin-left:auto}
.st .cm-cap,.st .cm-comments p{margin:4px 14px 0;font-size:18px;line-height:1.45}
.st .cm-cap b,.st .cm-comments b{font:500 15px var(--sans);margin-right:4px}
.st .cm-when{margin:6px 14px 0;font:400 12px var(--sans);color:var(--soft)}
.st .cm-add{display:flex;gap:8px;padding:8px 14px 14px}
.st .cm-add input{flex:1;border:0;border-bottom:1px solid var(--line);background:none;padding:10px 0;font:400 16px var(--body)}
.st .cm-add button{background:none;border:0;color:#5B6BD8;font:500 14px var(--sans);cursor:pointer}
@media(max-width:520px){.st .cm{padding-top:72px;gap:0}.st .cm-compose,.st .cm-post{margin-bottom:12px}}
`
