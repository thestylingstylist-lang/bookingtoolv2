// Her returns and refunds policy, in her own words, linked from the bottom of her store.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import { storeBySlug } from "@/lib/store"
import { DEFAULT_RETURNS } from "@/lib/returns"
import { STORE_CSS } from "../../styles"


export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const store = await storeBySlug((await params).slug)
  return { title: store ? `Returns and refunds · ${store.name}` : "Returns and refunds" }
}

export default async function Returns({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const text = store.returns_policy?.trim() || DEFAULT_RETURNS
  return (
    <div className="st app">
      <header className="top solid">
        <nav className="l"><a className="ic" href={`/store/${slug}`} aria-label="Back to the store"><svg width="24" height="14" viewBox="0 0 24 14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M23 7H2M8 1 2 7l6 6" /></svg></a></nav>
        <a className="logo" href={`/store/${slug}`}><span>{store.name.split(/\s+/)[0]}</span>{store.name.split(/\s+/).length > 1 && <small>{store.name.split(/\s+/).slice(1).join(" ")}</small>}</a>
        <nav className="r" />
      </header>
      <main className="page" style={{ maxWidth: 760, margin: "0 auto" }}>
        <h1>Returns and refunds</h1>
        {text.split(/\n{2,}/).map((block, i) => {
          const [first, ...rest] = block.split("\n")
          return rest.length ? (
            <section key={i} style={{ marginTop: 28 }}><h2 style={{ marginTop: 0 }}>{first}</h2><p className="lead" style={{ whiteSpace: "pre-line" }}>{rest.join("\n")}</p></section>
          ) : <p key={i} className="lead" style={{ marginTop: 20 }}>{first}</p>
        })}
        {(store.contact_email || store.owner_email) && <p className="lead" style={{ marginTop: 36 }}>Questions? Write to <a href={`mailto:${store.contact_email || store.owner_email}`}>{store.contact_email || store.owner_email}</a>.</p>}
      </main>
      <style>{STORE_CSS}</style>
    </div>
  )
}
