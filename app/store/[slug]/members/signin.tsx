"use client"

import { useActionState, useState } from "react"
import { memberSignIn, memberSignUp } from "./actions"
import { sendMemberLink } from "../actions"

// Sign in or create an account: password, or Continue with Google. The email link is only for a forgotten password.
export default function SignIn({ slug, note, startOn = "in", next = "members", join }: { slug: string; note?: string; startOn?: "in" | "up"; next?: "members" | "account"; join?: string }) {
  const [tab, setTab] = useState<"in" | "up" | "forgot">(startOn)
  const [inState, signIn, inBusy] = useActionState(memberSignIn.bind(null, slug), null)
  const [upState, signUp, upBusy] = useActionState(memberSignUp.bind(null, slug), null)
  const [fState, forgot, fBusy] = useActionState(sendMemberLink.bind(null, slug), null)
  return (
    <div className="si">
      {/* Members only sign in: membership is paid, so new members join at checkout. */}
      {!join && (
        <div className="si-tabs" role="tablist">
          <button role="tab" aria-selected={tab === "in"} onClick={() => setTab("in")}>Sign in</button>
          <button role="tab" aria-selected={tab === "up"} onClick={() => setTab("up")}>Create an account</button>
        </div>
      )}
      {note && <p className="mute" style={{ margin: "0 0 6px" }}>{note}</p>}
      {tab === "in" && (
        <form action={signIn} key="in">
          <input type="hidden" name="next" value={next} />
          <label className="f"><span>Email</span><input className="fld" type="email" name="email" autoComplete="email" required /></label>
          <label className="f"><span>Password</span><input className="fld" type="password" name="password" autoComplete="current-password" required /></label>
          {inState?.error && <p className="err">{inState.error}</p>}
          <button className="dark si-go" disabled={inBusy}>{inBusy ? "Signing in…" : "Sign in"}</button>
          <button type="button" className="si-link" onClick={() => setTab("forgot")}>{join ? "First time here, or forgot your password?" : "Forgot password?"}</button>
        </form>
      )}
      {tab === "up" && (upState?.sent ? (
        <p className="si-sent">Almost there. We&rsquo;ve emailed you a link to confirm it&rsquo;s you. Tap it and you&rsquo;re in. You only do this once.</p>
      ) : (
        <form action={signUp} key="up">
          <input type="hidden" name="next" value={next} />
          <label className="f"><span>Your name</span><input className="fld" name="name" autoComplete="name" required /></label>
          <label className="f"><span>Email</span><input className="fld" type="email" name="email" autoComplete="email" required /></label>
          <label className="f"><span>Choose a password</span><input className="fld" type="password" name="password" autoComplete="new-password" minLength={8} required /></label>
          {upState?.error && <p className="err">{upState.error}</p>}
          <button className="dark si-go" disabled={upBusy}>{upBusy ? "One moment…" : "Create my account"}</button>
        </form>
      ))}
      {tab === "forgot" && (fState?.sent ? (
        <p className="si-sent">If there&rsquo;s an account with that email, a sign-in link is on its way. Once you&rsquo;re in, you can set a new password under Account.</p>
      ) : (
        <form action={forgot} key="forgot">
          <p className="mute" style={{ margin: "18px 0 0" }}>Enter your email and we&rsquo;ll send you a link to get back in.</p>
          <label className="f"><span>Email</span><input className="fld" type="email" name="email" autoComplete="email" required /></label>
          {fState?.error && <p className="err">{fState.error}</p>}
          <button className="dark si-go" disabled={fBusy}>{fBusy ? "Sending…" : "Send me a link"}</button>
          <button type="button" className="si-link" onClick={() => setTab("in")}>&larr; Back to sign in</button>
        </form>
      ))}
      {join && tab === "in" && <p className="si-join">Not a member yet? <a href={join}>Join the community &rarr;</a></p>}
      {tab !== "forgot" && (
        <>
          <div className="si-or"><span>or</span></div>
          <a className="si-google" href={`/store/${slug}/members/google?next=${next}`}>
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.2 5.6c4.2-3.9 7.1-9.6 7.1-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.5 0 20.1 0 24s1 7.5 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.2-5.6c-2 1.4-4.7 2.3-8.7 2.3-6.3 0-11.6-4.1-13.5-9.9l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>
            Continue with Google
          </a>
        </>
      )}
    </div>
  )
}
