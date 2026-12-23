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
import { STORE_CSS } from "../../styles"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Members", robots: { index: false } }

const when = (iso: string) => formatInTimeZone(new Date(iso), "America/New_York", "EEEE, MMMM d 'at' h:mm a 'ET'")

export default async function Members({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ welcome?: string; expired?: string }> }) {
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
        <p className="lead">{sp.expired ? "That link has expired. Enter your email for a new one." : "Enter the email you used at checkout, and we'll send you a link to sign in."}</p>
        <SignInForm slug={slug} />
      </>
    )
  } else {
    const [products, sessions, owned, mine] = await Promise.all([storeProducts(store.id, true), storeSessions(store.id), ownedBy(store, signedIn), storeMember(store.id, signedIn)])
    await seenMember(store.id, signedIn)
    const downloads = products.filter((p) => p.kind === "digital" && owned.productIds.has(p.id))
    const membership = products.find((p) => p.kind === "membership" && p.active)
    const now = Date.now()
    const upcoming = sessions.filter((s) => !s.starts_at || new Date(s.starts_at).getTime() > now - 2 * 3600000)
    const past = sessions.filter((s) => s.starts_at && new Date(s.starts_at).getTime() <= now - 2 * 3600000 && s.recording_url).reverse()
    body = (
      <>
        <h1>{sp.welcome ? "Thank you. You're in." : "Welcome back."}</h1>
        <p className="lead">Signed in as {signedIn}. <a href={`/store/${slug}/members/signout`}>Sign out</a></p>
        {(mine?.role || mine?.tags?.length) ? (
          <p className="tags">{mine?.role && <span className="tag role">{mine.role}</span>}{mine?.tags?.map((t) => <span className="tag" key={t}>{t}</span>)}</p>
        ) : null}

        {owned.member ? (
          <>
            {liveNow(store) && <p className="lead" style={{ marginTop: 24 }}><b>Live now.</b> <a className="btn" href={liveNow(store)!} target="_blank" rel="noreferrer">Join</a></p>}
            <p style={{ marginTop: 24 }}><a className="btn" href={`/store/${slug}/community`}>Open the community</a></p>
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
                <p className="lead">Choose a time that works for you.</p>
                <a className="btn" href={store.booking_url}>Book a time</a>
              </>
            )}
            <p className="note" style={{ marginTop: 40 }}>Your membership is active. <a href={`/store/${slug}/members/manage`}>Manage your membership</a></p>
          </>
        ) : membership ? (
          <>
            <h2>{membership.title}</h2>
            <p className="lead">Live sessions and recordings are for members.</p>
            <a className="btn line" href={`/store/${slug}#membership`}>See the membership</a>
          </>
        ) : null}

        <h2>Your downloads</h2>
        {downloads.length ? (
          <div className="rows">
            {downloads.map((p) => (
              <div className="row" key={p.id}>
                <div><b>{p.title}</b></div>
                {p.file_path ? <a className="btn" href={`/store/${slug}/download/${p.id}`}>Download</a> : <small>Coming soon</small>}
              </div>
            ))}
          </div>
        ) : (
          <p className="lead">Nothing here yet. <a href={`/store/${slug}`}>Visit the store</a></p>
        )}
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
      <main className="page">{body}</main>
      <style>{STORE_CSS}</style>
    </div>
  )
}
