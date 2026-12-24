"use client"

import { readCart } from "../cart"

// Puts the membership in her bag and goes straight to checkout. Free memberships go to a free account.
export default function JoinButton({ slug, id, free }: { slug: string; id: string; free: boolean }) {
  function join() {
    if (free) { location.href = `/store/${slug}/account?get=${id}`; return }
    const { ids } = readCart(slug)
    try { localStorage.setItem(`cart_${slug}`, JSON.stringify([...ids.filter((v) => v !== id), id])) } catch {}
    location.href = `/store/${slug}/checkout`
  }
  return <button className="dark" onClick={join}>Join now</button>
}
