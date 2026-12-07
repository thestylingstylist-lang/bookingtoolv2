"use client"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cutive-mono/400.css"
import { useActionState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { signUp } from "./actions"

// First name, email, "Send me the guide". Access opens here straight away.
export default function SignupForm({ resource = "cash-offer-guide" }: { resource?: string }) {
  const router = useRouter()
  const [state, submit, pending] = useActionState(signUp, null)
  useEffect(() => {
    if (state?.ok) {
      router.push("/resources")
      router.refresh()
    }
  }, [state, router])
  return (
    <>
      <form className="sign" action={submit}>
        <input type="hidden" name="resource" value={resource} />
        <input name="first_name" placeholder="First name" autoComplete="given-name" required aria-label="First name" />
        <input name="email" type="email" placeholder="Email" autoComplete="email" required aria-label="Email" />
        <button className="btn" type="submit" disabled={pending}>
          {pending ? "Sending…" : "Send me the guide"}
        </button>
      </form>
      {state?.error && <p className="err">{state.error}</p>}
      <p className="fine">Free access for 30 days.</p>
    </>
  )
}
