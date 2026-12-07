import type { Metadata } from "next"
import { cookies } from "next/headers"
import { ACCESS_COOKIE, RESOURCES, readToken } from "@/lib/resources"
import { MVR_CSS } from "./styles"
import SignupForm from "./signup-form"
import Remember from "./remember"

export const metadata: Metadata = { title: "Resources · Marvberry", description: "Free guides from Marvberry." }
export const dynamic = "force-dynamic"

export default async function ResourcesPage({ searchParams }: { searchParams: Promise<{ access?: string }> }) {
  const { access: fromLink } = await searchParams
  const linkToken = readToken(fromLink) ? fromLink! : null
  const cookieToken = (await cookies()).get(ACCESS_COOKIE)?.value
  const token = linkToken ?? (readToken(cookieToken) ? cookieToken! : null)
  const access = readToken(token)
  const until = access ? new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "America/New_York" }).format(access.expires) : ""

  return (
    <div className="mvr">
      <header className="bar">
        <a className="bwm" href="/" aria-label="Marvberry" />
      </header>
      <main>
        <p className="lab">Marvberry / Resources</p>
        <h1>Resources</h1>
        <p className="sub">Guides for you and the clients you serve.</p>
        {!access && (
          <section className="gate" aria-label="Get access">
            <h2>Get the guides.</h2>
            <SignupForm />
          </section>
        )}
        {access && <p className="until">Your access runs until {until}.</p>}
        <div className="grid">
          {RESOURCES.map((r) => (
            <article className="card" key={r.slug}>
              <a href={`/resources/${r.slug}`} className={`cover${r.cover ? " img" : ""}`} aria-label={r.title}>
                {r.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.cover} alt="" />
                ) : (
                  <>
                    <span className="cn">RESOURCE {r.n}</span>
                    <span className="ct">{r.title}</span>
                  </>
                )}
              </a>
              <p className="cl">Resource {r.n}</p>
              <h2>{r.title}</h2>
              <p>{r.line}</p>
              {access && (
                <a className="btn" href={`/resources/download/${r.slug}?access=${encodeURIComponent(token!)}`}>
                  Download
                </a>
              )}
            </article>
          ))}
        </div>
      </main>
      <footer>
        <a href="/privacy">Privacy policy</a>
      </footer>
      {linkToken && <Remember token={linkToken} />}
      <style>{MVR_CSS}</style>
    </div>
  )
}
