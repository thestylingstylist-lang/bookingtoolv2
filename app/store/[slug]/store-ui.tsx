"use client"

import { useEffect, useMemo, useState } from "react"
import { loadStripe } from "@stripe/stripe-js"
import { EmbeddedCheckout, EmbeddedCheckoutProvider } from "@stripe/react-stripe-js"
import { startStoreCheckout } from "./actions"

export type Item = { id: string; kind: "digital" | "membership" | "external"; title: string; description: string | null; price: string; cents: number; image: string | null; external_url: string | null }

// The cart lives in this browser, per store.
function useCart(slug: string) {
  const key = `cart_${slug}`
  const [ids, setIds] = useState<string[]>([])
  useEffect(() => {
    try { setIds(JSON.parse(localStorage.getItem(key) || "[]")) } catch {}
  }, [key])
  const save = (next: string[]) => {
    setIds(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch {}
  }
  return { ids, save }
}

export function StoreFront({ slug, items, membership, membershipIntro, stripeKey, ready }: { slug: string; items: Item[]; membership: Item | null; membershipIntro: string | null; stripeKey: string; ready: boolean }) {
  const { ids, save } = useCart(slug)
  const [open, setOpen] = useState(false)
  const [checkout, setCheckout] = useState<{ secret: string; account: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState("")
  const all = useMemo(() => [...(membership ? [membership] : []), ...items], [membership, items])
  const inCart = all.filter((i) => ids.includes(i.id))
  const total = inCart.reduce((a, i) => a + i.cents, 0)

  const add = (i: Item) => {
    let next = ids.includes(i.id) ? ids : [...ids, i.id]
    if (i.kind === "membership") next = next.filter((x) => x === i.id || all.find((a) => a.id === x)?.kind !== "membership")
    save(next)
    setOpen(true)
  }
  const remove = (id: string) => save(ids.filter((x) => x !== id))

  async function go() {
    setErr("")
    setBusy(true)
    const r = await startStoreCheckout(slug, inCart.map((i) => i.id))
    setBusy(false)
    if (!r.ok) return setErr(r.error)
    setCheckout({ secret: r.clientSecret, account: r.account })
  }

  const stripePromise = useMemo(() => (checkout && stripeKey ? loadStripe(stripeKey, { stripeAccount: checkout.account }) : null), [checkout, stripeKey])
  const digital = items.filter((i) => i.kind === "digital")
  const external = items.filter((i) => i.kind === "external")

  return (
    <>
      <button className="cartbtn floating" onClick={() => setOpen(true)} aria-label="Open cart" style={{ position: "fixed", top: 16, right: "max(4vw,18px)", zIndex: 40, background: "#fbfaf8" }}>
        Cart <span>{inCart.length}</span>
      </button>

      {membership && (
        <section className="member" id="membership">
          <div className="mt">
            <h2>{membership.title}</h2>
            <p>{membershipIntro || membership.description}</p>
          </div>
          <div className="mp">
            <div className="amt">{membership.price}<small> / month</small></div>
            <button className="btn" style={{ marginTop: 22 }} onClick={() => add(membership)}>{ids.includes(membership.id) ? "In your cart" : "Add to cart"}</button>
          </div>
        </section>
      )}

      {digital.length > 0 && (
        <>
          <h2 className="sec">Digital products</h2>
          <div className="grid">
            {digital.map((i) => (
              <Card key={i.id} i={i} tag="Instant download" action={<button className="btn" onClick={() => add(i)}>{ids.includes(i.id) ? "In your cart" : "Add to cart"}</button>} />
            ))}
          </div>
        </>
      )}

      {external.length > 0 && (
        <>
          <h2 className="sec">Printed journals</h2>
          <div className="grid">
            {external.map((i) => (
              <Card key={i.id} i={i} tag="Printed and shipped by Amazon" action={i.external_url ? <a className="btn line" href={i.external_url} target="_blank" rel="noreferrer">Buy on Amazon</a> : null} />
            ))}
          </div>
        </>
      )}

      {open && (
        <div className="drawer" onClick={(e) => e.target === e.currentTarget && !checkout && setOpen(false)}>
          <div className="panel">
            <h2>{checkout ? "Checkout" : "Your cart"}<button className="x" aria-label="Close" onClick={() => { setOpen(false); setCheckout(null) }}>×</button></h2>
            {checkout && stripePromise ? (
              <EmbeddedCheckoutProvider stripe={stripePromise} options={{ clientSecret: checkout.secret }}>
                <EmbeddedCheckout />
              </EmbeddedCheckoutProvider>
            ) : inCart.length === 0 ? (
              <p className="note">Your cart is empty.</p>
            ) : (
              <>
                {inCart.map((i) => (
                  <div key={i.id} className="line-it">
                    {i.image ? <img src={i.image} alt="" /> : <span />}
                    <div><b>{i.title}</b><small>{i.kind === "membership" ? `${i.price} / month` : `${i.price} · instant download`}</small></div>
                    <button onClick={() => remove(i.id)}>Remove</button>
                  </div>
                ))}
                <div className="tot"><span>Total today</span><span>${(total / 100).toFixed(2)}</span></div>
                {inCart.some((i) => i.kind === "membership") && <p className="note">Your membership renews each month. Cancel anytime from the members&rsquo; area.</p>}
                {err && <p className="err">{err}</p>}
                <button className="btn" onClick={go} disabled={busy || !ready}>{busy ? "Opening checkout…" : ready ? "Check out" : "Checkout opens soon"}</button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}

function Card({ i, tag, action }: { i: Item; tag: string; action: React.ReactNode }) {
  return (
    <article className="card">
      <div className="ph">{i.image ? <img src={i.image} alt={i.title} loading="lazy" /> : null}</div>
      <h3>{i.title}</h3>
      <p className="pr">{i.price}</p>
      {i.description && <p className="ds">{i.description}</p>}
      <p className="tag">{tag}</p>
      {action}
    </article>
  )
}
