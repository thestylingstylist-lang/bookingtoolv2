"use client"

import { useActionState } from "react"
import { sendMemberLink } from "../actions"

export default function SignInForm({ slug }: { slug: string }) {
  const [state, act, busy] = useActionState(sendMemberLink.bind(null, slug), null)
  if (state?.sent) return <p className="lead">Check your email. If you&rsquo;ve bought from this store with that address, your sign-in link is on its way.</p>
  return (
    <form className="signin" action={act}>
      <input type="email" name="email" placeholder="Your email" autoComplete="email" required />
      <button className="btn" disabled={busy}>{busy ? "Sending…" : "Email me a sign-in link"}</button>
      {state?.error && <p className="err" style={{ width: "100%" }}>{state.error}</p>}
    </form>
  )
}
