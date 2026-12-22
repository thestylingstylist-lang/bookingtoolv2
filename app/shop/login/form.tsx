"use client"

import { useActionState } from "react"
import { sendOwnerLink } from "./actions"

export default function OwnerSignIn() {
  const [state, act, busy] = useActionState(sendOwnerLink, null)
  if (state?.sent) return <p className="text-sm text-neutral-600">Check your email. If that address runs a store, your sign-in link is on its way. It works for 30 minutes.</p>
  return (
    <form action={act} className="grid gap-3">
      <label className="grid gap-1 text-xs font-medium text-neutral-600">Your email
        <input name="email" type="email" required autoComplete="email" className="h-12 rounded-lg border border-neutral-300 bg-white px-3 text-base" />
      </label>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button disabled={busy} className="h-12 rounded-lg bg-neutral-900 text-sm text-white disabled:opacity-60">{busy ? "Sending…" : "Email me a sign-in link"}</button>
    </form>
  )
}
