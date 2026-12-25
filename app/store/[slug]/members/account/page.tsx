// A member's account: their details, password, membership and what they own.
import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { cookies } from "next/headers"
import { storeBySlug, storeProducts, readToken, memberCookie, ownedBy, storeMember, memberGift } from "@/lib/store"
import { setMyGift } from "../actions"
import MemberShell from "../shell"
import AccountForm from "./form"
import SaveButton from "@/app/save-button"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Account", robots: { index: false } }

export default async function Account({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ gift?: string }> }) {
  const { slug } = await params
  const store = await storeBySlug(slug)
  if (!store) notFound()
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(slug))?.value)
  if (!me || me.s !== slug) redirect(`/store/${slug}/members`)
  const [products, owned, mine] = await Promise.all([storeProducts(store.id, true), ownedBy(store, me.e), storeMember(store.id, me.e)])
  const membership = products.find((p) => p.kind === "membership")
  const bought = products.filter((p) => p.kind === "digital" && owned.productIds.has(p.id))
  const hasPw = !!mine?.has_password
  const g = owned.member && store.allow_gift ? await memberGift(store, me.e).catch(() => null) : null
  const said = (await searchParams).gift
  return (
    <MemberShell slug={slug} name={store.name} logo={store.logo_url} on="account" member={owned.member} who={mine?.name || me.e}>
      <h1 className="serif" style={{ fontSize: "clamp(36px,3.6vw,48px)", lineHeight: 1.05, margin: "0 0 34px" }}>Your account</h1>
      <div className="ac">
        <section>
          <span className="k">Your details</span>
          <AccountForm slug={slug} name={mine?.name ?? ""} email={me.e} hasPassword={hasPw} />
        </section>
        <section>
          <span className="k">Membership</span>
          <div className="ac-row">
            <div><b className="serif">{membership?.title ?? "Membership"}</b><small>{owned.member ? "Active." : "Not a member yet."}</small></div>
            {owned.member && membership?.access !== "free" ? <a className="line-btn" href={`/store/${slug}/members/manage`}>Manage or cancel</a> : !owned.member && membership ? <a className="line-btn" href={`/store/${slug}/join`}>Join</a> : null}
          </div>
          {owned.member && store.allow_gift && membership?.access !== "free" && (
            <>
              <span className="k" style={{ display: "block", marginTop: 40 }}>A little extra each month</span>
              <form action={setMyGift.bind(null, slug)} className="ac-row">
                <div><b className="serif">{g?.cents ? `$${(g.cents / 100).toFixed(2)} a month` : `Support ${store.name}`}</b><small>{g?.cents ? "Thank you. Change the amount any time, or set it to 0 to stop." : g ? "Add any amount each month, on top of your membership. It starts with your next payment." : "Add any amount each month, on top of your membership. You confirm your card on the next page."}</small></div>
                <span style={{ display: "flex", gap: 12, alignItems: "center" }}><span>$<input name="gift" inputMode="decimal" defaultValue={g?.cents ? (g.cents / 100).toFixed(2) : ""} placeholder="5" aria-label="Monthly gift" style={{ width: 70, border: 0, borderBottom: "1px solid var(--line)", background: "transparent", font: "inherit", padding: "4px 0" }} /></span><SaveButton className="line-btn">Save</SaveButton></span>
              </form>
              {said === "saved" && <p className="mute" style={{ margin: "6px 0 0", fontSize: 13 }}>Saved. Thank you for giving.</p>}
              {said === "stopped" && <p className="mute" style={{ margin: "6px 0 0", fontSize: 13 }}>Your monthly gift is stopped.</p>}
              {said === "small" && <p style={{ margin: "6px 0 0", fontSize: 13, color: "#9A3B2E" }}>A gift needs to be at least $0.50.</p>}
              {said === "error" && <p style={{ margin: "6px 0 0", fontSize: 13, color: "#9A3B2E" }}>That didn&rsquo;t save. Please try again.</p>}
            </>
          )}
        </section>
        {/* Downloads they bought, in their own place. Hidden until there's something to show. */}
        {bought.length > 0 && <section>
          <span className="k">Your downloads</span>
          {bought.map((p) => (
            <div className="ac-row" key={p.id}>
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>{p.image_url && <img src={p.image_url} alt="" style={{ width: 44, height: 54, objectFit: "cover" }} />}<div><b className="serif">{p.title}</b><small>Download</small></div></div>
              {p.file_path ? <a className="line-btn" href={`/store/${slug}/download/${p.id}`}>Download</a> : <small className="mute">Coming soon</small>}
            </div>
          ))}
        </section>}
      </div>
      <style>{`.ac{display:grid;grid-template-columns:minmax(0,420px) minmax(0,520px);gap:clamp(40px,6vw,90px)}.ac-row{display:flex;justify-content:space-between;align-items:center;gap:18px;border-top:1px solid var(--line);padding:16px 0;margin-top:12px}.ac-row b{display:block;font-size:21px}.ac-row small{color:var(--mute);font-size:12.5px}@media(max-width:900px){.ac{grid-template-columns:1fr}}`}</style>
    </MemberShell>
  )
}
