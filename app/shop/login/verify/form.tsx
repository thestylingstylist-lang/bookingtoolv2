"use client"

import { useActionState } from "react"
import { verifyOwnerCode } from "./actions"

export default function VerifyForm() {
  const [state, act, busy] = useActionState(verifyOwnerCode, null)
  return (
    <form action={act} className="grid gap-3">
      <label className="grid gap-1 text-xs font-medium text-neutral-600">6-digit code
        <input name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} required autoFocus className="h-14 rounded-lg border border-neutral-300 bg-white px-3 text-center text-2xl tracking-[0.4em]" />
      </label>
      {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
      <button disabled={busy} className="h-12 rounded-lg bg-neutral-900 text-sm text-white disabled:opacity-60">{busy ? "Checking…" : "Continue"}</button>
    </form>
  )
}
