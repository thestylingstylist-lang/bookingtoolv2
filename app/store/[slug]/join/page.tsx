// Join the community: her cover, her welcome, what members get, and one button to checkout.
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { storeBySlug, storeProducts, usd, perWords, billingOf } from "@/lib/store"
import { community } from "@/lib/community"
import { pageText } from "@/lib/page-content"
import { MB_CSS } from "../members/shell"
import { CloseSignIn } from "../members/close"
import JoinButton from "./join-button"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const store = await storeBySlug((await params).slug)
  return { title: { absolute: store ? `Join · ${community(store.community, store.name).name}` : "Join" } }
}

export default async function Join({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const club = (await storeProducts(store.id)).find((p) => p.kind === "membership")
  const c = community(store.community, store.name)
  const photo = c.cover ?? club?.image_url ?? (slug === "dorraine-ministry" ? pageText(store.page).royal_photo : null) ?? store.banner_url
  const price = !club ? "" : club.access === "free" ? "Free" : club.access === "donation" ? "By donation" : `${usd(club.price_cents)}${perWords(club)}`
  return (
    <div className="mb si-page jn">
      <a className="si-photo" href={`/store/${slug}`} aria-label="Back to the store">{photo ? <img src={photo} alt="" /> : null}</a>
      <div className="si-side">
        <CloseSignIn href={`/store/${slug}`} />
        <a className="mb-mark" href={`/store/${slug}`}>{store.logo_url ? <img src={store.logo_url} alt={store.name} /> : store.name.split(/\s+/)[0]}</a>
        <div className="si-body">
          <span className="k">Join the community</span>
          <h1 className="serif">{club?.title ?? c.name}</h1>
          {c.welcome && <p className="serif jn-w">{c.welcome}</p>}
          {club?.description && <p className="mute" style={{ margin: "0 0 22px", whiteSpace: "pre-line" }}>{club.description}</p>}
          <ul className="jn-l">
            <li>The community feed, with posts from {store.name.split(/\s+/)[0]} and members</li>
            <li>Her live sessions and gatherings, with recordings after</li>
            <li>Everything shared with members, in your Library</li>
          </ul>
          {club ? (
            <>
              <p className="jn-p">{price}{(club.access === "paid" || !club.access) && billingOf(club) !== "once" ? <span className="mute"> &middot; cancel anytime</span> : null}</p>
              <JoinButton slug={slug} id={club.id} free={club.access === "free"} />
            </>
          ) : <p className="mute">Membership opens soon.</p>}
          <p className="mute" style={{ fontSize: 13, marginTop: 22 }}>Already a member? <a href={`/store/${slug}/members`} style={{ color: "var(--ink)", borderBottom: "1px solid var(--ink)" }}>Sign in</a></p>
        </div>
      </div>
      <style>{MB_CSS + JN_CSS}</style>
    </div>
  )
}

const JN_CSS = `
.si-page{grid-template-columns:minmax(0,1.1fr) minmax(360px,1fr)}
.si-photo{position:relative;display:block;min-height:100vh;background:#E7E4DE}
.si-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.si-side{position:relative;padding:44px clamp(28px,6vw,90px);display:flex;flex-direction:column;min-height:100vh}
.si-x{position:absolute;top:26px;right:26px;width:44px;height:44px;display:grid;place-items:center;font-size:30px;line-height:1;color:var(--mute)}
.si-body{margin:auto 0;max-width:440px;width:100%;padding:40px 0}
.si-body h1{font-size:clamp(40px,4.6vw,58px);line-height:1.02;margin:12px 0 12px}
.jn-w{font-style:italic;font-size:22px;margin:0 0 16px}
.jn-l{margin:0 0 26px;padding:0;list-style:none;border-top:1px solid var(--line)}
.jn-l li{padding:12px 0;border-bottom:1px solid var(--line);font-size:14px}
.jn-p{font-size:16px;margin:0 0 16px}
.jn .dark{display:block;width:100%;text-align:center;padding:17px}
@media (max-width:860px){.si-page{grid-template-columns:1fr}.si-photo{min-height:34vh}.si-side{min-height:auto;padding:28px 22px 40px}}
`
