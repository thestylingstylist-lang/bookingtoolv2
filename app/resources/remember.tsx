"use client"
// Opened from the email link: keep the access on this device, then tidy the address bar.
import { useEffect } from "react"
import { rememberAccess } from "./actions"

export default function Remember({ token }: { token: string }) {
  useEffect(() => {
    rememberAccess(token)
      .then(() => window.history.replaceState(null, "", "/resources"))
      .catch(() => {})
  }, [token])
  return null
}
