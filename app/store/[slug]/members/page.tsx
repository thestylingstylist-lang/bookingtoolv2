// The members' area: sign in or create an account, then the library of everything they have.
import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { cookies } from "next/headers"
import { formatInTimeZone } from "date-fns-tz"
import { storeBySlug, storeProducts, storeSessions, readToken, memberCookie, ownedBy, seenMember, storeMember, usd, perWords } from "@/lib/store"
import { pageText } from "@/lib/page-content"
import MemberShell from "./shell"
import SignInPage from "./signin-page"
import { community } from "@/lib/community"
import { whoIs } from "../community/data"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Members", robots: { index: false } }

const when = (iso: string) => formatInTimeZone(new Date(iso), "America/New_York", "EEE, MMM d · h:mm a 'ET'")

export default async function Members({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ welcome?: string; expired?: string; get?: string; e?: string; join?: string; library?: string }> }) {
  const { slug } = await params
  const sp = await searchParams
  const store = await storeBySlug(slug)
  if (!store) notFound()
  // The store's owner (and Marvberry admins) go straight into the community they host.
  const host = await whoIs(store)
  if (host?.isOwner && !sp.library) redirect(`/store/${slug}/community`)
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(slug))?.value)
  const signedIn = me && me.s === slug ? me.e : null
  const page = pageText(store.page)
  const photo = (slug === "dorraine-ministry" ? page.royal_photo : null) || store.banner_url

  if (!signedIn) {
    const note = sp.expired ? "That link has expired. Sign in, or ask for a new link." : sp.e === "google" ? "Google sign-in didn't go through. Please try again, or use your email." : undefined
    const club = (await storeProducts(store.id)).find((p) => p.kind === "membership")
    return <SignInPage join={`/store/${slug}/join`} slug={slug} name={store.name} logo={store.logo_url} photo={photo} next="members" title="Welcome." line={`Your members’ area with ${store.name}.`} note={note} />
  }

  const [products, sessions, owned, mine] = await Promise.all([storeProducts(store.id, true), storeSessions(store.id), ownedBy(store, signedIn), storeMember(store.id, signedIn)])
  await seenMember(store.id, signedIn)
  // Members walk straight into the community; the Library is one tap away in the menu.
  if (owned.member && !sp.library) redirect(`/store/${slug}/community`)
  const membership = products.find((p) => p.kind === "membership" && p.active)
  const now = Date.now()
  const upcoming = sessions.filter((s) => !s.starts_at || new Date(s.starts_at).getTime() > now - 2 * 3600000)
  const past = sessions.filter((s) => s.starts_at && new Date(s.starts_at).getTime() <= now - 2 * 3600000 && s.recording_url).reverse()
  const price = (p: { access?: string | null; price_cents: number; kind: string; billing?: string | null }) => (p.access === "free" ? "Free" : p.access === "donation" ? "By donation" : `${usd(p.price_cents)}${perWords(p)}`)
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

  // Not a member yet: no product grid here (that's the shop). Just an invitation to join.
  if (!owned.member) {
    const cc = community(store.community, store.name)
    const cover = cc.cover ?? membership?.image_url ?? photo
    return (
      <MemberShell slug={slug} name={store.name} logo={store.logo_url} on="library" member={false} who={mine?.name || signedIn}>
        <div className="nm">
          <div className="nm-ph">{cover ? <img src={cover} alt="" /> : null}</div>
          <div className="nm-tx">
            <span className="k">Members</span>
            <h1 className="serif">You&rsquo;re not a member yet.</h1>
            {cc.welcome && <p className="serif" style={{ fontStyle: "italic", fontSize: 21, margin: "0 0 14px" }}>{cc.welcome}</p>}
            <p className="mute">{membership ? `Join ${membership.title} to step inside: the community, her live sessions and everything shared with members.` : "Membership opens soon."}</p>
            {membership && <a className="dark" href={`/store/${slug}/join`}>Join{membership.access === "paid" || !membership.access ? ` · ${price(membership)}` : ""}</a>}
            <p className="mute" style={{ fontSize: 13, marginTop: 26 }}>Looking for something you bought? <a href={`/store/${slug}/account`} style={{ color: "var(--ink)", borderBottom: "1px solid var(--ink)" }}>It&rsquo;s in your account</a>.</p>
          </div>
        </div>
        <style>{`.nm{display:grid;grid-template-columns:minmax(0,420px) minmax(0,480px);gap:clamp(32px,5vw,72px);align-items:center;min-height:70vh}.nm-ph{aspect-ratio:4/5;background:#E7E4DE;overflow:hidden}.nm-ph img{width:100%;height:100%;object-fit:cover;display:block}.nm-tx h1{font-size:clamp(36px,3.8vw,52px);line-height:1.05;margin:12px 0 14px}.nm-tx p{margin:0 0 28px}@media(max-width:860px){.nm{grid-template-columns:1fr;min-height:0}}`}</style>
      </MemberShell>
    )
  }

  return (
    <MemberShell slug={slug} name={store.name} logo={store.logo_url} on="library" member={owned.member} who={mine?.name || signedIn}>
      <div className="lb-head">
        <h1 className="serif">{sp.welcome ? "You're in. Welcome." : first ? `Welcome back, ${first}.` : "Welcome back."}</h1>
        <span className="k">{yours} in your library</span>
      </div>
      {/* The Library holds only what's theirs as a member: the membership and what they own. The rest is in the shop. */}
      <div className="lb-grid">
        {items.filter((a) => a.open && !a.out).map((a) => (
          <a key={a.id} className={`lb-it${a.open ? "" : " locked"}`} href={a.href} {...(a.out ? { target: "_blank", rel: "noreferrer" } : {})}>
            <span className="lb-ph">{a.image ? <img src={a.image} alt="" loading="lazy" /> : null}{!a.open && <span className="lb-lock" aria-hidden="true"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1"><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><circle cx="12" cy="15.5" r="1.3" /></svg></span>}</span>
            <b className="serif">{a.title}</b>
            <small>{a.status}</small>
          </a>
        ))}
      </div>
      <p className="mute" style={{ marginTop: 28, fontSize: 13 }}>Looking for more? <a href={`/store/${slug}/shop`} style={{ color: "var(--ink)", borderBottom: "1px solid var(--ink)" }}>Visit the shop</a>.</p>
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
