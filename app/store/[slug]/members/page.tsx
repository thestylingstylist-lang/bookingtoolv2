// The members' area: what they've bought, their membership, the Zoom sessions and booking.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cookies } from "next/headers"
import { formatInTimeZone } from "date-fns-tz"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/im-fell-english/400.css"
import "@fontsource/pinyon-script/400.css"
import "@fontsource/jost/400.css"
import { liveNow, storeBySlug, storeProducts, storeSessions, readToken, memberCookie, ownedBy, seenMember, storeMember } from "@/lib/store"
import SignInForm from "./signin-form"
import { pageText } from "@/lib/page-content"
import { usd } from "@/lib/store"
import { STORE_CSS } from "../../styles"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Members", robots: { index: false } }

const when = (iso: string) => formatInTimeZone(new Date(iso), "America/New_York", "EEEE, MMMM d 'at' h:mm a 'ET'")

export default async function Members({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ welcome?: string; expired?: string; get?: string }> }) {
  const { slug } = await params
  const sp = await searchParams
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(slug))?.value)
  const signedIn = me && me.s === slug ? me.e : null

  let body: React.ReactNode
  if (!signedIn) {
    body = (
      <>
        <h1>Members</h1>
        <p className="lead">{sp.expired ? "That link has expired. Enter your email for a new one." : sp.get ? "Enter your email and we'll send you a link. It opens your free download and everything else that's free here." : "Enter the email you used at checkout, and we'll send you a link to sign in."}</p>
        <SignInForm slug={slug} />
      </>
    )
  } else {
    const [products, sessions, owned, mine] = await Promise.all([storeProducts(store.id, true), storeSessions(store.id), ownedBy(store, signedIn), storeMember(store.id, signedIn)])
    await seenMember(store.id, signedIn)
    const membership = products.find((p) => p.kind === "membership" && p.active)
    const now = Date.now()
    const upcoming = sessions.filter((s) => !s.starts_at || new Date(s.starts_at).getTime() > now - 2 * 3600000)
    const page = pageText(store.page)
    const badge = (p: { access?: string | null; price_cents: number; kind: string }) => (p.access === "free" ? "Free" : p.access === "donation" ? "By donation" : `${usd(p.price_cents)}${p.kind === "membership" ? " / month" : ""}`)
    const areas = [
      ...(membership ? [{ id: membership.id, title: membership.title, image: membership.image_url ?? (slug === "dorraine-ministry" ? page.royal_photo : store.banner_url), open: owned.member, openLabel: "Enter", badge: badge(membership), href: owned.member ? `/store/${slug}/community` : `/store/${slug}#circle`, out: false }] : []),
      ...products.filter((p) => p.active && p.kind !== "membership").map((p) => {
        const open = p.kind === "external" || owned.productIds.has(p.id)
        return { id: p.id, title: p.title, image: p.image_url, open, openLabel: p.kind === "external" ? "On Amazon" : p.file_path ? "Download" : "Coming soon", badge: badge(p), href: p.kind === "external" ? p.external_url ?? "#" : open ? (p.file_path ? `/store/${slug}/download/${p.id}` : "#") : `/store/${slug}#journals`, out: p.kind === "external" }
      }),
    ]
    const past = sessions.filter((s) => s.starts_at && new Date(s.starts_at).getTime() <= now - 2 * 3600000 && s.recording_url).reverse()
    body = (
      <>
        <h1 className="mx-h">{sp.welcome ? "Thank you. You're in." : "Choose where to begin"}</h1>
        {(mine?.role || mine?.tags?.length) ? (
          <p className="tags" style={{ textAlign: "center" }}>{mine?.role && <span className="tag role">{mine.role}</span>}{mine?.tags?.map((t) => <span className="tag" key={t}>{t}</span>)}</p>
        ) : null}
        {owned.member && liveNow(store) && <a className="cm-live mx-live" href={liveNow(store)!} target="_blank" rel="noreferrer"><span><i aria-hidden="true" />Live now</span><b>Join</b></a>}

        <div className="mx-grid">
          {areas.map((a) => {
            const inner = (
              <>
                {a.image ? <img src={a.image} alt="" loading="lazy" /> : <span className="mx-ph" />}
                <span className="mx-shade" />
                {!a.open && <span className="mx-lock" aria-hidden="true"><svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" strokeWidth="1"><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /><circle cx="12" cy="15.5" r="1.3" /></svg></span>}
                <span className="mx-cap"><span className="mx-tag">{a.open ? a.openLabel : a.badge}</span><b className="mx-t">{a.title}</b></span>
              </>
            )
            return <a key={a.id} className={`mx-card${a.open ? "" : " locked"}`} href={a.href} {...(a.out ? { target: "_blank", rel: "noreferrer" } : {})} aria-label={`${a.title}${a.open ? "" : `, ${a.badge}`}`}>{inner}</a>
          })}
        </div>

        {owned.member && (
          <>
            <h2>Live sessions</h2>
            {upcoming.length ? (
              <div className="rows">
                {upcoming.map((s) => (
                  <div className="row" key={s.id}>
                    <div><b>{s.title}</b><small>{s.starts_at ? when(s.starts_at) : "Date to be announced"}{s.details ? ` · ${s.details}` : ""}</small></div>
                    {s.zoom_url ? <a className="btn" href={s.zoom_url} target="_blank" rel="noreferrer">Join on Zoom</a> : null}
                  </div>
                ))}
              </div>
            ) : (
              <p className="lead">The next session will be posted here.</p>
            )}
            {past.length > 0 && (
              <>
                <h2>Recordings</h2>
                <div className="rows">
                  {past.map((s) => (
                    <div className="row" key={s.id}>
                      <div><b>{s.title}</b><small>{when(s.starts_at!)}</small></div>
                      <a className="btn line" href={s.recording_url!} target="_blank" rel="noreferrer">Watch</a>
                    </div>
                  ))}
                </div>
              </>
            )}
            {store.booking_url && (
              <>
                <h2>Book a session</h2>
                <a className="btn" href={store.booking_url}>Book a time</a>
              </>
            )}
          </>
        )}
        <p className="mx-foot">{signedIn} · {owned.member && membership?.access !== "free" ? <><a href={`/store/${slug}/members/manage`}>My membership</a> · </> : null}<a href={`/store/${slug}/members/signout`}>Sign out</a></p>
      </>
    )
  }

  return (
    <div className="st app">
      <header className="top solid">
        <nav className="l"><a className="ic" href={`/store/${slug}`} aria-label="Back to the store"><svg width="24" height="14" viewBox="0 0 24 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M23 7H2M8 1 2 7l6 6" /></svg></a></nav>
        <a className="logo" href={`/store/${slug}`}>{store.logo_url ? <img src={store.logo_url} alt={store.name} /> : <><span>{store.name.split(/\s+/)[0]}</span>{store.name.split(/\s+/).length > 1 && <small>{store.name.split(/\s+/).slice(1).join(" ")}</small>}</>}</a>
        <nav className="r" />
      </header>
      <main className={signedIn ? "page mx" : "page"}>{body}</main>
      <style>{STORE_CSS + MX_CSS}</style>
    </div>
  )
}

// The members' home: every area as a tall card. Open ones go straight in; the rest show a lock and how to get it.
const MX_CSS = `
.st .page.mx{max-width:none;padding-left:max(4vw,16px);padding-right:max(4vw,16px)}
.st .page.mx .mx-h{text-align:center;font:400 clamp(34px,4vw,56px)/1.15 var(--serif);letter-spacing:0;text-transform:none;color:var(--ink);margin:32px 0 clamp(36px,4vw,56px)}
.st .mx-live{max-width:1400px;margin:0 auto 24px}
.st .cm-live{display:flex;align-items:center;justify-content:space-between;padding:16px 2px;border-bottom:1px solid var(--line);color:var(--ink);text-decoration:none}
.st .cm-live span{display:flex;align-items:center;gap:10px;font:italic 400 22px var(--serif)}
.st .cm-live i{width:8px;height:8px;border-radius:50%;background:#B3423A;animation:mxpulse 1.6s ease-in-out infinite}
.st .cm-live b{font:500 12px var(--sans);letter-spacing:.2em;text-transform:uppercase;border-bottom:1px solid currentColor;padding-bottom:2px}
@keyframes mxpulse{50%{opacity:.35}}
.st .mx-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(12px,1.6vw,24px);max-width:1400px;margin:0 auto}
.st .mx-card{position:relative;aspect-ratio:2/3;border-radius:6px;overflow:hidden;display:block;color:#fff;text-decoration:none;background:#E9E0D2}
.st .mx-card img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform .9s cubic-bezier(.2,.7,.2,1)}
.st .mx-card:hover img{transform:scale(1.04)}
.st .mx-ph{position:absolute;inset:0;background:linear-gradient(160deg,#D9C8B4,#8E6A58)}
.st .mx-shade{position:absolute;inset:0;background:linear-gradient(to top,rgba(30,22,16,.78) 0%,rgba(30,22,16,.25) 38%,rgba(30,22,16,0) 60%)}
.st .mx-card.locked .mx-shade{background:linear-gradient(to top,rgba(30,22,16,.82) 0%,rgba(30,22,16,.35) 45%,rgba(30,22,16,.12) 100%)}
.st .mx-lock{position:absolute;left:50%;top:42%;translate:-50% -50%;width:clamp(84px,9vw,132px);aspect-ratio:1;border:1px solid rgba(255,255,255,.85);border-radius:50%;display:grid;place-items:center;color:#fff}
.st .mx-cap{position:absolute;left:8%;right:8%;bottom:clamp(16px,1.8vw,26px);display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}
.st .mx-tag{font:500 11px var(--sans);letter-spacing:.22em;text-transform:uppercase;opacity:.9}
.st .mx-t{font:400 clamp(24px,2.2vw,36px)/1.15 var(--serif)}
.st .mx-foot{text-align:center;margin:64px 0 0;font:400 13px var(--sans);letter-spacing:.12em;text-transform:uppercase;color:var(--soft)}
.st .mx-foot a{color:var(--ink)}
.st .page.mx h2{max-width:1400px;margin-left:auto;margin-right:auto}
.st .page.mx .rows,.st .page.mx>.lead{max-width:1400px;margin-left:auto;margin-right:auto}
@media(max-width:1100px){.st .mx-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:760px){.st .mx-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.st .mx-t{font:400 clamp(24px,2.2vw,36px)/1.15 var(--serif)}.st .mx-cap{position:absolute;left:8%;right:8%;bottom:clamp(16px,1.8vw,26px);display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}
.st .mx-tag{font:500 11px var(--sans);letter-spacing:.22em;text-transform:uppercase;opacity:.9}}
`
