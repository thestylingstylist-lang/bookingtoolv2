import type { Metadata } from "next"
import { cookies } from "next/headers"
import { ACCESS_COOKIE, RESOURCES, readToken } from "@/lib/resources"
import { MVR_CSS } from "./styles"
import { redirect } from "next/navigation"
import Remember from "./remember"

export const metadata: Metadata = { title: "The Reading Room · Marvberry", description: "Original publications, perspectives and practical guides for real estate professionals." }
export const dynamic = "force-dynamic"

export default async function ResourcesPage({ searchParams }: { searchParams: Promise<{ access?: string }> }) {
  const { access: fromLink } = await searchParams
  const linkToken = readToken(fromLink) ? fromLink! : null
  const cookieToken = (await cookies()).get(ACCESS_COOKIE)?.value
  const token = linkToken ?? (readToken(cookieToken) ? cookieToken! : null)
  const access = readToken(token)
  // The Reading Room is behind the signup. No access, or expired: back to the guide's signup page.
  if (!access) redirect("/resources/cash-offer-guide")
  const until = access ? new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", timeZone: "America/New_York" }).format(access.expires) : ""

  return (
    <div className="mvr">
      <div className="top">
        <header className="bar">
          <a className="bwm" href="/" aria-label="Marvberry" />
        </header>
        <nav className="menu" aria-label="Main">
          <a href="/chat">Private fitting</a>
        </nav>
      </div>
      <main>
        <p className="lab">Marvberry / The Reading Room</p>
        <h1>The Reading Room</h1>
        <p className="sub">A collection of original publications, perspectives and practical guides thoughtfully developed for real estate professionals. Here, we explore the human side of real estate — the decisions, conversations and relationships that shape an agent's business.</p>
        <p className="sub">Everything we publish is designed to support the work you do and the people who depend on you.</p>
        <p className="until">Your access runs until {until}.</p>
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
              <a className="btn" href={`/resources/download/${r.slug}?access=${encodeURIComponent(token!)}`}>
                Download
              </a>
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
