// Store owners: Continue with Google. Google confirms the email; if it runs a store, they're in.
// The Google session is closed straight away so it's never a Marvberry agent sign-in.
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { signToken, OWNER_COOKIE } from "@/lib/store"

export async function GET(req: Request) {
  const url = new URL(req.url)
  const back = (q: string) => NextResponse.redirect(new URL(`/shop/login${q}`, req.url), 303)
  const supabase = await createClient()
  const code = url.searchParams.get("code")
  if (!code) {
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${url.origin}/shop/login/google`, queryParams: { prompt: "select_account" } } })
    if (error || !data.url) { console.error("[owner google]", error); return back("?e=google") }
    const go = NextResponse.redirect(data.url, 303)
    // If Google's return lands on the home page instead, this tells the site to finish here.
    go.cookies.set("mb_google_owner", "1", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 })
    return go
  }
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  const email = data.user?.email?.toLowerCase()
  await supabase.auth.signOut({ scope: "local" }).catch(() => null)
  if (error || !email) { console.error("[owner google]", error); return back("?e=google") }
  const { data: store } = await createAdminClient().from("stores").select("id").eq("owner_email", email).maybeSingle()
  if (!store) return back("?e=nostore")
  const res = NextResponse.redirect(new URL("/shop/manage", req.url), 303)
  res.cookies.delete("mb_google_owner")
  res.cookies.set(OWNER_COOKIE, signToken({ st: store.id, e: email, x: Date.now() + 30 * 86400000 }), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 30 * 86400 })
  return res
}
