// The members' area: sign in or create an account, then the library of everything they have.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cookies } from "next/headers"
import { formatInTimeZone } from "date-fns-tz"
import { storeBySlug, storeProducts, storeSessions, readToken, memberCookie, ownedBy, seenMember, storeMember, usd } from "@/lib/store"
import { pageText } from "@/lib/page-content"
import MemberShell, { MB_CSS } from "./shell"
import SignIn from "./signin"
import { CloseSignIn } from "./close"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Members", robots: { index: false } }

const when = (iso: string) => formatInTimeZone(new Date(iso), "America/New_York", "EEE, MMM d · h:mm a 'ET'")

export default async function Members({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ welcome?: string; expired?: string; get?: string; e?: string; join?: string }> }) {
  const { slug } = await params
  const sp = await searchParams
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(slug))?.value)
  const signedIn = me && me.s === slug ? me.e : null
  const page = pageText(store.page)
  const photo = (slug === "dorraine-ministry" ? page.royal_photo : null) || store.banner_url

  if (!signedIn) {
    const note = sp.expired ? "That link has expired. Sign in, or ask for a new link." : sp.e === "google" ? "Google sign-in didn't go through. Please try again, or use your email." : sp.get ? "Sign in or create a free account, and your free download is waiting inside." : undefined
    return (
      <div className="mb si-page">
        <a className="si-photo" href={`/store/${slug}`} aria-label="Back to the store">{photo ? <img src={photo} alt="" /> : null}</a>
        <div className="si-side">
          <CloseSignIn href={`/store/${slug}`} />
          <a className="mb-mark" href={`/store/${slug}`}>{store.logo_url ? <img src={store.logo_url} alt={store.name} /> : store.name.split(/\s+/)[0]}</a>
          <div className="si-body">
            <span className="k">Members</span>
            <h1 className="serif">Welcome.</h1>
            <p className="mute" style={{ margin: "0 0 22px" }}>Everything you have with {store.name} is waiting inside.</p>
            <SignIn slug={slug} note={note} startOn={sp.join || sp.get ? "up" : "in"} />
          </div>
          <a className="mute" style={{ fontSize: 12.5 }} href={`/store/${slug}`}>&larr; Back to the store</a>
        </div>
        <style>{MB_CSS + SI_CSS}</style>
      </div>
    )
  }

  const [products, sessions, owned, mine] = await Promise.all([storeProducts(store.id, true), storeSessions(store.id), ownedBy(store, signedIn), storeMember(store.id, signedIn)])
  await seenMember(store.id, signedIn)
  const membership = products.find((p) => p.kind === "membership" && p.active)
  const now = Date.now()
  const upcoming = sessions.filter((s) => !s.starts_at || new Date(s.starts_at).getTime() > now - 2 * 3600000)
  const past = sessions.filter((s) => s.starts_at && new Date(s.starts_at).getTime() <= now - 2 * 3600000 && s.recording_url).reverse()
  const price = (p: { access?: string | null; price_cents: number; kind: string }) => (p.access === "free" ? "Free" : p.access === "donation" ? "By donation" : `${usd(p.price_cents)}${p.kind === "membership" ? " a month" : ""}`)
  const items = [
    ...(membership ? [{ id: membership.id, title: membership.title, image: membership.image_url ?? photo, open: owned.member, status: owned.member ? "Yours · Enter" : `${price(membership)} · Join`, href: owned.member ? `/store/${slug}/community` : `/store/${slug}#circle`, out: false }] : []),
    ...products.filter((p) => p.active && p.kind !== "membership").map((p) => {
      const open = p.kind === "external" || owned.productIds.has(p.id)
      const status = p.kind === "external" ? "On Amazon" : open ? (p.file_path ? "Yours · Download" : "Yours · Coming soon") : `${price(p)} · Unlock`
      return { id: p.id, title: p.title, image: p.image_url, open, status, href: p.kind === "external" ? p.external_url ?? "#" : open ? (p.file_path ? `/store/${slug}/download/${p.id}` : "#") : `/store/${slug}#journals`, out: p.kind === "external" }
    }),
  ]
  const yours = items.filter((i) => i.open).length
  const first = (mine?.name ?? "").trim().split(/\s+/)[0]

  return (
    <MemberShell slug={slug} name={store.name} logo={store.logo_url} on="library" member={owned.member} who={mine?.name || signedIn}>
      <div className="lb-head">
        <h1 className="serif">{sp.welcome ? "You're in. Welcome." : first ? `Welcome back, ${first}.` : "Welcome back."}</h1>
        <span className="k">{yours} in your library</span>
      </div>
      <div className="lb-grid">
        {items.map((a) => (
          <a key={a.id} className={`lb-it${a.open ? "" : " locked"}`} href={a.href} {...(a.out ? { target: "_blank", rel: "noreferrer" } : {})}>
            <span className="lb-ph">{a.image ? <img src={a.image} alt="" loading="lazy" /> : null}{!a.open && <span className="lb-lock" aria-hidden="true"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1"><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><circle cx="12" cy="15.5" r="1.3" /></svg></span>}</span>
            <b className="serif">{a.title}</b>
            <small>{a.status}</small>
          </a>
        ))}
      </div>
      {owned.member && (upcoming.length > 0 || past.length > 0 || store.booking_url) && (
        <div className="lb-sessions">
          {upcoming.length > 0 && <><span className="k">Coming up</span>{upcoming.map((s) => (
            <div className="lb-row" key={s.id}>
              <div><b className="serif">{s.title}</b><small>{s.starts_at ? when(s.starts_at) : "Date to be announced"}{s.details ? ` · ${s.details}` : ""}</small></div>
              {s.zoom_url && <a className="line-btn" href={s.zoom_url} target="_blank" rel="noreferrer">Join</a>}
            </div>
          ))}</>}
          {past.length > 0 && <><span className="k" style={{ marginTop: 34, display: "block" }}>Recordings</span>{past.map((s) => (
            <div className="lb-row" key={s.id}>
              <div><b className="serif">{s.title}</b><small>{when(s.starts_at!)}</small></div>
              <a className="line-btn" href={s.recording_url!} target="_blank" rel="noreferrer">Watch</a>
            </div>
          ))}</>}
          {store.booking_url && <div className="lb-row"><div><b className="serif">Book a session</b><small>Time one-on-one</small></div><a className="line-btn" href={store.booking_url}>Book</a></div>}
        </div>
      )}
      <style>{LB_CSS}</style>
    </MemberShell>
  )
}

const SI_CSS = `
.si-page{grid-template-columns:minmax(0,1.1fr) minmax(360px,1fr)}
.si-photo{position:relative;min-height:100vh;background:#E7E4DE}
.si-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.si-photo{display:block;cursor:pointer}
.si-side{position:relative;padding:44px clamp(28px,6vw,90px);display:flex;flex-direction:column;min-height:100vh}
.si-x{position:absolute;top:26px;right:26px;width:44px;height:44px;display:grid;place-items:center;font-size:30px;line-height:1;color:var(--mute)}
.si-x:hover{color:var(--ink)}
.si-body{margin:auto 0;max-width:420px;width:100%;padding:40px 0}
.si-body h1{font-size:clamp(44px,5vw,62px);line-height:1;margin:12px 0 10px}
.si-tabs{display:flex;gap:26px;border-bottom:1px solid var(--line)}
.si-tabs button{background:none;border:0;border-bottom:1.5px solid transparent;margin-bottom:-1px;padding:10px 0;font:400 14px Jost,system-ui,sans-serif;color:#A39E95;cursor:pointer}
.si-tabs button[aria-selected=true]{color:var(--ink);border-bottom-color:var(--ink)}
.si .si-go{width:100%;margin-top:30px;padding:16px}
.si-link{display:block;background:none;border:0;padding:0;margin:16px 0 0;color:var(--mute);font:inherit;font-size:13px;cursor:pointer}
.si-or{display:flex;align-items:center;gap:14px;margin:26px 0;color:var(--mute);font-size:12px}
.si-or:before,.si-or:after{content:"";flex:1;height:1px;background:var(--line)}
.si-google{display:flex;align-items:center;justify-content:center;gap:12px;border:1px solid #CFCBC3;padding:14px;font-size:14px}
.si-google:hover{border-color:var(--ink)}
.si-sent{margin:24px 0 0;font:400 20px/1.4 "Cormorant Garamond",Georgia,serif}
@media (max-width:860px){.si-page{grid-template-columns:1fr}.si-photo{min-height:34vh}.si-side{min-height:auto;padding:28px 22px 40px}.si-body{padding:20px 0 30px}}
`
const LB_CSS = `
.mb .live{color:var(--ink)}
.lb-head{display:flex;justify-content:space-between;align-items:baseline;gap:20px;margin-bottom:30px}
.lb-head h1{font-size:clamp(36px,3.6vw,48px);line-height:1.05;margin:0}
.lb-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:34px 26px}
.lb-it{display:block}
.lb-ph{display:block;aspect-ratio:3/4;background:#E7E4DE;overflow:hidden}
.lb-ph img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .9s cubic-bezier(.2,.7,.2,1)}
.lb-it:hover .lb-ph img{transform:scale(1.03)}
.lb-it b{display:block;font-size:20px;line-height:1.2;margin-top:14px}
.lb-it small{color:var(--mute);font-size:12px}
.lb-ph{position:relative}
.lb-lock{position:absolute;inset:0;display:grid;place-items:center;color:#fff;background:rgba(24,20,16,.28)}
.lb-lock svg{width:clamp(76px,8vw,116px);height:clamp(76px,8vw,116px);padding:22%;border:1px solid rgba(255,255,255,.85);border-radius:50%}
.lb-sessions{margin-top:64px;max-width:760px}
.lb-row{display:flex;justify-content:space-between;align-items:center;gap:20px;border-top:1px solid var(--line);padding:16px 0}
.lb-row:last-child{border-bottom:1px solid var(--line)}
.lb-sessions .k+.lb-row{margin-top:12px}
.lb-row b{display:block;font-size:21px}
.lb-row small{color:var(--mute);font-size:12.5px}
@media (max-width:1100px){.lb-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:640px){.lb-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:26px 16px}.lb-head{flex-direction:column;gap:6px}}
`
