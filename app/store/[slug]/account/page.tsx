// The shop account (the person icon): their details, what they've bought, and their downloads.
// The members' area is its own door; one sign-in works for both.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cookies } from "next/headers"
import { storeBySlug, storeProducts, readToken, memberCookie, ownedBy, storeMember } from "@/lib/store"
import { pageText } from "@/lib/page-content"
import { MB_CSS } from "../members/shell"
import SignInPage from "../members/signin-page"
import AccountForm from "../members/account/form"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Your account", robots: { index: false } }

export default async function ShopAccount({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ e?: string; expired?: string; get?: string }> }) {
  const { slug } = await params
  const sp = await searchParams
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(slug))?.value)
  const page = pageText(store.page)
  const photo = (slug === "dorraine-ministry" ? page.royal_photo : null) || store.banner_url
  if (!me || me.s !== slug) {
    const note = sp.expired ? "That link has expired. Sign in, or ask for a new link." : sp.e === "google" ? "Google sign-in didn't go through. Please try again, or use your email." : sp.get ? "Create a free account, or sign in, and your free download is waiting inside." : undefined
    return <SignInPage slug={slug} name={store.name} logo={store.logo_url} photo={photo} next="account" title="Welcome." line="Your orders and downloads, all in one place." note={note} startOn={sp.get ? "up" : "in"} />
  }
  const [products, owned, mine] = await Promise.all([storeProducts(store.id, true), ownedBy(store, me.e), storeMember(store.id, me.e)])
  const bought = products.filter((p) => p.kind === "digital" && owned.productIds.has(p.id))
  const base = `/store/${slug}`
  return (
    <div className="mb sa">
      <header className="sa-top">
        <a className="mb-mark" href={base}>{store.logo_url ? <img src={store.logo_url} alt={store.name} /> : store.name.split(/\s+/)[0]}</a>
        <nav>
          <a href={`${base}/members`}>Members&rsquo; area</a>
          <a href={`${base}/members/signout?to=store`}>Sign out</a>
          <a className="mb-home" href={base} aria-label="Back to the store" title="Back to the store"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 10.5 12 3.8l8.5 6.7" /><path d="M5.8 9v10.7h12.4V9" /><path d="M10 19.7v-5.2h4v5.2" /></svg></a>
        </nav>
      </header>
      <main className="sa-main">
        <h1 className="serif">Your account</h1>
        <div className="sa-grid">
          <section>
            <span className="k">Your orders &amp; downloads</span>
            {bought.length === 0 ? <p className="mute" style={{ marginTop: 14 }}>Nothing yet. Everything you buy shows here, ready to download.</p> : bought.map((p) => (
              <div className="sa-row" key={p.id}>
                <div style={{ display: "flex", gap: 14, alignItems: "center" }}>{p.image_url && <img src={p.image_url} alt="" style={{ width: 48, height: 58, objectFit: "cover" }} />}<div><b className="serif">{p.title}</b><small>Download</small></div></div>
                {p.file_path ? <a className="line-btn" href={`${base}/download/${p.id}`}>Download</a> : <small className="mute">Coming soon</small>}
              </div>
            ))}
            {owned.member && <div className="sa-row"><div><b className="serif">Your membership</b><small>Active. Renews each month.</small></div><a className="line-btn" href={`${base}/members`}>Open</a></div>}
          </section>
          <section>
            <span className="k">Your details</span>
            <AccountForm slug={slug} name={mine?.name ?? ""} email={me.e} hasPassword={!!mine?.has_password} />
          </section>
        </div>
      </main>
      <style>{MB_CSS + SA_CSS}</style>
    </div>
  )
}

const SA_CSS = `
.mb.sa{display:block}
.sa-top{display:flex;justify-content:space-between;align-items:center;gap:20px;padding:28px clamp(20px,5vw,64px);border-bottom:1px solid var(--line)}
.sa-top nav{display:flex;align-items:center;gap:22px;font-size:13px;color:var(--mute)}
.sa-top nav a:hover{color:var(--ink)}
.sa-main{padding:48px clamp(20px,5vw,64px) 90px}
.sa-main h1{font-size:clamp(36px,3.6vw,48px);line-height:1.05;margin:0 0 36px}
.sa-grid{display:grid;grid-template-columns:minmax(0,560px) minmax(0,420px);gap:clamp(40px,6vw,96px)}
.sa-row{display:flex;justify-content:space-between;align-items:center;gap:18px;border-top:1px solid var(--line);padding:16px 0;margin-top:12px}
.sa-row b{display:block;font-size:21px}
.sa-row small{color:var(--mute);font-size:12.5px}
@media(max-width:900px){.sa-grid{grid-template-columns:1fr}.sa-top nav{gap:14px}}
`
