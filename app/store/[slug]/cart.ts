"use client"

import { useEffect, useState } from "react"

// The cart lives in this browser, per store: what's in it, plus the amounts they chose and any discount code.
export type CartExtras = { given: Record<string, string>; gift: string; code: string }
const blank: CartExtras = { given: {}, gift: "", code: "" }

export function readCart(slug: string): { ids: string[]; x: CartExtras } {
  try {
    return { ids: JSON.parse(localStorage.getItem(`cart_${slug}`) || "[]"), x: { ...blank, ...JSON.parse(localStorage.getItem(`cartx_${slug}`) || "{}") } }
  } catch {
    return { ids: [], x: blank }
  }
}

export function clearCart(slug: string) {
  try { localStorage.removeItem(`cart_${slug}`); localStorage.removeItem(`cartx_${slug}`) } catch {}
}

export function useCart(slug: string) {
  const [ids, setIds] = useState<string[]>([])
  const [x, setX] = useState<CartExtras>(blank)
  useEffect(() => {
    const c = readCart(slug)
    setIds(c.ids)
    setX(c.x)
  }, [slug])
  const save = (next: string[]) => {
    setIds(next)
    try { localStorage.setItem(`cart_${slug}`, JSON.stringify(next)) } catch {}
  }
  const extras = (next: Partial<CartExtras>) => {
    setX((old) => {
      const v = { ...old, ...next }
      try { localStorage.setItem(`cartx_${slug}`, JSON.stringify(v)) } catch {}
      return v
    })
  }
  return { ids, save, x, extras }
}

export const cents = (v: string | undefined) => Math.round((parseFloat(v || "") || 0) * 100)
export const dollars = (c: number) => `$${(c / 100).toFixed(2)}`
export const kindLabel = (i: { kind: string; access?: string | null; ship?: boolean }) => (i.kind === "membership" ? "Membership" : i.ship ? "Product" : "Download")
export const typeLabel = (i: { kind: string; every?: string; ship?: boolean }) => (i.kind === "membership" ? (i.every ?? "Monthly") : i.ship ? "Shipped" : "Instant")
