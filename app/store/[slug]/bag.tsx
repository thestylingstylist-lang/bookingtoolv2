"use client"

// One bag for the whole store: the home page and the shop page share it.
import { useEffect, useState } from "react"
import { useCart, cents, dollars, kindLabel, typeLabel } from "./cart"
import { CO_CSS } from "../checkout-css"
import { CheckoutFlow } from "./checkout/checkout-ui"
import type { Item } from "./store-ui"

export function useBag({ slug, all, gift = false, tax = false, ready, name = "", logo = null, fullPage = false }: { slug: string; all: Item[]; gift?: boolean; tax?: boolean; ready: boolean; name?: string; logo?: string | null; fullPage?: boolean }) {
  const { ids, save, x, extras } = useCart(slug)
  const [open, setOpenRaw] = useState(false)
  // "cart" shows the bag; "pay" carries on to checkout in the same slide-out.
  const [stage, setStage] = useState<"cart" | "pay">("cart")
  const setOpen = (v: boolean) => { setOpenRaw(v); if (!v) setStage("cart") }
  const [err, setErr] = useState("")
  const inCart = all.filter((i) => ids.includes(i.id) && i.kind !== "external" && i.access !== "free")
  const canGift = gift && inCart.some((i) => i.kind === "membership")
  const giftCents = canGift ? cents(x.gift) : 0
  const total = inCart.reduce((a, i) => a + (i.access === "donation" ? cents(x.given[i.id]) : i.cents), 0) + giftCents
  // "Edit cart" from checkout comes back with the bag open.
  useEffect(() => { if (new URLSearchParams(location.search).get("cart") === "1") setOpen(true) }, [])
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpenRaw(false); setStage("cart") } }
    addEventListener("keydown", esc)
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", esc) }
  }, [open])

  const add = (i: Item) => {
    if (i.access === "free") { window.location.href = `/store/${slug}/account?get=${i.id}`; return }
    let next = ids.includes(i.id) ? ids : [...ids, i.id]
    if (i.kind === "membership") next = next.filter((v) => v === i.id || all.find((a) => a.id === v)?.kind !== "membership")
    save(next)
    setOpen(true)
  }
  const remove = (id: string) => save(ids.filter((v) => v !== id))
  function go() {
    setErr("")
    if (giftCents > 0 && giftCents < 50) return setErr("A monthly gift needs to be at least $0.50.")
    if (inCart.some((i) => i.access === "donation" && cents(x.given[i.id]) < 50)) return setErr("Enter an amount of at least $0.50 for each donation.")
    if (fullPage) window.location.href = `/store/${slug}/checkout`
    else setStage("pay")
  }

  const sheet = (
    <>
      {open && stage === "pay" && (
        <>
          <CheckoutFlow slug={slug} name={name} logo={logo} items={inCart.map((i) => ({ id: i.id, kind: i.kind, title: i.title, image: i.image, access: i.access ?? "paid", cents: i.cents, price: i.price, ship: !!i.ship, ...(i.every ? { every: i.every } : {}) }))} gift={gift} stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""} ready={ready} sheet={{ close: () => setOpen(false), back: () => setStage("cart") }} />
          <style>{CO_CSS}</style>
        </>
      )}
      {open && stage === "cart" && (
        <div className="co cart" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="sheet" role="dialog" aria-label="Your cart">
            <div className="list">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <button className="k" style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }} onClick={() => setOpen(false)}>&larr; Back to the store</button>
                <button className="x sm" aria-label="Close" onClick={() => setOpen(false)}>&times;</button>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 16 }}>
                <h1>Your cart</h1>
                <span className="k">{inCart.length} {inCart.length === 1 ? "item" : "items"}</span>
              </div>
              {inCart.length === 0 ? (
                <p className="mute" style={{ marginTop: 40 }}>Your cart is empty.</p>
              ) : (
                <>
                  <div className="th k"><span>Item</span><span className="ty">Type</span><span style={{ textAlign: "right" }}>Price</span><span /></div>
                  {inCart.map((i) => (
                    <div key={i.id} className="it">
                      <span className="who">{i.image ? <img src={i.image} alt="" /> : <span className="ph" />}<span style={{ minWidth: 0 }}><b>{i.title}</b><span className="k">{kindLabel(i)}</span></span></span>
                      <span className="ty">{typeLabel(i)}</span>
                      <span className="pr">
                        {i.access === "donation" ? (
                          <span className="money">$<input inputMode="decimal" value={x.given[i.id] ?? ""} onChange={(e) => extras({ given: { ...x.given, [i.id]: e.target.value.replace(/[^0-9.]/g, "") } })} placeholder="Your amount" aria-label={`Your amount for ${i.title}`} /></span>
                        ) : (
                          <>{i.was && <s className="mute" style={{ marginRight: 8 }}>{i.was}</s>}{i.price}</>
                        )}
                      </span>
                      <button className="rm" onClick={() => remove(i.id)} aria-label={`Remove ${i.title}`}>&times;</button>
                    </div>
                  ))}
                  {inCart.some((i) => !i.ship) && <p className="mute" style={{ fontSize: 12.5, marginTop: 28 }}>{inCart.some((i) => i.kind === "digital" && !i.ship) ? "Downloads" : "Your membership"}{inCart.some((i) => i.kind === "digital" && !i.ship) && inCart.some((i) => i.kind === "membership") ? " and your membership" : ""} open the moment you pay.</p>}
                </>
              )}
            </div>
            <div className="sum">
              <button className="x lg" aria-label="Close" onClick={() => setOpen(false)}>&times;</button>
              <h2>Summary</h2>
              <div className="row"><span>Subtotal</span><span>{dollars(total - giftCents)}</span></div>
              {tax && <div className="row mute"><span>Tax</span><span>At checkout</span></div>}
              <div className="opt">
                <div className="row"><span>Discount code</span><input className="inl" value={x.code} onChange={(e) => extras({ code: e.target.value.toUpperCase().replace(/\s/g, "") })} placeholder="Enter code" aria-label="Discount code" /></div>
                {canGift && <div className="row"><span style={{ whiteSpace: "nowrap" }}>Monthly gift <small className="mute">&middot; optional</small></span><span className="money">$<input inputMode="decimal" value={x.gift} onChange={(e) => extras({ gift: e.target.value.replace(/[^0-9.]/g, "") })} placeholder="0" aria-label="Monthly gift in dollars" /></span></div>}
              </div>
              <div className="tot" style={{ marginTop: "auto" }}><span className="k">Total today</span><b>{dollars(total)}</b></div>
              {inCart.some((i) => i.kind === "membership" && i.every !== "One time") && <p className="mute" style={{ fontSize: 12, margin: "10px 0 0" }}>Your membership renews automatically. Cancel anytime from the members&rsquo; area.</p>}
              {err && <p className="err">{err}</p>}
              <button className="dark" style={{ marginTop: 22 }} onClick={go} disabled={!inCart.length || !ready}>{ready ? "Checkout" : "Checkout opens soon"}</button>
            </div>
          </div>
          <style>{CO_CSS}</style>
        </div>
      )}
    </>
  )
  return { ids, inCart, open, setOpen, add, remove, sheet }
}
