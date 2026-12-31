"use client"
// The hero's last words drop in and change, one at a time. With reduced motion on, it stays on "buy from you."
import { useEffect, useState } from "react"

const WORDS = ["buy from you.", "book with you.", "shop with you.", "learn from you.", "join you."]

export default function HeroWords() {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const t = setInterval(() => setI((n) => (n + 1) % WORDS.length), 2600)
    return () => clearInterval(t)
  }, [])
  return (
    <span className="h6-words">
      <span className="h6-sr">buy from you.</span>
      <span className="h6-word" key={i} aria-hidden>{WORDS[i]}</span>
    </span>
  )
}
