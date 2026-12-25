"use client"

import { useActionState, useState } from "react"
import { sendOwnerLink, ownerPasswordSignIn } from "./actions"

export default function OwnerSignIn() {
  const [state, act, busy] = useActionState(sendOwnerLink, null)
  const [pwState, pwAct, pwBusy] = useActionState(ownerPasswordSignIn, null)
  const [useLink, setUseLink] = useState(false)
  if (state?.sent) return <p className="text-sm text-neutral-600">Check your email. If that address runs a store, your sign-in link is on its way. It works for 30 minutes.</p>
  return (
    <div className="grid gap-5">
    <a href="/shop/login/google" className="flex h-12 items-center justify-center gap-3 rounded-lg border border-neutral-300 bg-white text-sm text-neutral-900">
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
      Continue with Google
    </a>
    <p className="text-center text-xs tracking-[0.2em] text-neutral-500 uppercase">or</p>
    {useLink ? (
      <form action={act} className="grid gap-3">
        <label className="grid gap-1 text-xs font-medium text-neutral-600">Your email
          <input name="email" type="email" required autoComplete="email" className="h-12 rounded-lg border border-neutral-300 bg-white px-3 text-base" />
        </label>
        {state?.error && <p className="text-sm text-red-700">{state.error}</p>}
        <button disabled={busy} className="h-12 rounded-lg bg-neutral-900 text-sm text-white disabled:opacity-60">{busy ? "Sending…" : "Email me a sign-in link"}</button>
        <button type="button" onClick={() => setUseLink(false)} className="text-sm text-neutral-600 underline">Sign in with my password instead</button>
      </form>
    ) : (
      <form action={pwAct} className="grid gap-3">
        <label className="grid gap-1 text-xs font-medium text-neutral-600">Your email
          <input name="email" type="email" required autoComplete="email" className="h-12 rounded-lg border border-neutral-300 bg-white px-3 text-base" />
        </label>
        <label className="grid gap-1 text-xs font-medium text-neutral-600">Password
          <input name="password" type="password" required autoComplete="current-password" className="h-12 rounded-lg border border-neutral-300 bg-white px-3 text-base" />
        </label>
        {pwState?.error && <p className="text-sm text-red-700">{pwState.error}</p>}
        <button disabled={pwBusy} className="h-12 rounded-lg bg-neutral-900 text-sm text-white disabled:opacity-60">{pwBusy ? "Signing in…" : "Sign in"}</button>
        <button type="button" onClick={() => setUseLink(true)} className="text-sm text-neutral-600 underline">Forgot it, or never set one? Email me a sign-in link</button>
      </form>
    )}
    </div>
  )
}
