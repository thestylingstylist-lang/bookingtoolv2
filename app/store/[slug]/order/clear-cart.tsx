"use client"

import { useEffect } from "react"
import { clearCart } from "../cart"

// Paid: the cart starts fresh next time.
export function ClearCart({ slug }: { slug: string }) {
  useEffect(() => clearCart(slug), [slug])
  return null
}
