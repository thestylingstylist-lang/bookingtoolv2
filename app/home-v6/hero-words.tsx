"use client"
// The hero's last words type themselves out, hold, then make way for the next. With reduced motion on, it stays on "buy from you."
import { useEffect, useState } from "react"

const WORDS = ["buy from you.", "book with you.", "shop with you.", "learn from you.", "join you."]

export default function HeroWords() {
  const [text, setText] = useState(WORDS[0])
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let w = 0, n = WORDS[0].length, back = false, t: ReturnType<typeof setTimeout>
    const step = () => {
      const word = WORDS[w]
      if (!back && n === word.length) { back = true; t = setTimeout(step, 1900); return }
      if (back && n === 0) { back = false; w = (w + 1) % WORDS.length; t = setTimeout(step, 260); return }
      n += back ? -1 : 1
      setText(WORDS[w].slice(0, n))
      t = setTimeout(step, back ? 32 : 78)
    }
    t = setTimeout(step, 1900)
    return () => clearTimeout(t)
  }, [])
  return (
    <span className="h6-words">
      <span className="h6-sr">buy from you.</span>
      <span className="h6-word" aria-hidden>{text}<i className="h6-caret" /></span>
    </span>
  )
}
