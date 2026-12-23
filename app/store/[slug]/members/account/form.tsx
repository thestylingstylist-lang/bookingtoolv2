"use client"

import { useActionState } from "react"
import { saveAccount } from "../actions"

export default function AccountForm({ slug, name, email, hasPassword }: { slug: string; name: string; email: string; hasPassword: boolean }) {
  const [state, act, busy] = useActionState(saveAccount.bind(null, slug), null)
  return (
    <form action={act}>
      <label className="f"><span>Name</span><input className="fld" name="name" defaultValue={name} autoComplete="name" /></label>
      <label className="f"><span>Email</span><input className="fld" value={email} readOnly style={{ color: "var(--mute)" }} /></label>
      <label className="f"><span>{hasPassword ? "New password (leave blank to keep yours)" : "Set a password, so you can sign in without a link"}</span><input className="fld" type="password" name="password" autoComplete="new-password" minLength={8} /></label>
      {state?.error && <p className="err">{state.error}</p>}
      {state?.ok && <p className="okmsg">{state.ok}</p>}
      <button className="dark" style={{ marginTop: 28 }} disabled={busy}>{busy ? "Saving…" : "Save"}</button>
    </form>
  )
}
