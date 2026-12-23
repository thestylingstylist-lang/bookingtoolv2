"use client"

import { useEffect } from "react"

// Sign-in closes like a panel: the X, a tap on the photo, or Escape all go back to the store.
export function CloseSignIn({ href }: { href: string }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") location.href = href }
    addEventListener("keydown", esc)
    return () => removeEventListener("keydown", esc)
  }, [href])
  return <a className="si-x" href={href} aria-label="Close and go back to the store">&times;</a>
}
