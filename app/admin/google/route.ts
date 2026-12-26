// The Marvberry team: Continue with Google into the admin. Anyone else is signed straight back out.
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/admin"

export async function GET(req: Request) {
  const url = new URL(req.url)
  const supabase = await createClient()
  const code = url.searchParams.get("code")
  if (!code) {
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${url.origin}/admin/google`, queryParams: { prompt: "select_account" } } })
    if (error || !data.url) return NextResponse.redirect(new URL("/team?e=google", req.url), 303)
    const go = NextResponse.redirect(data.url, 303)
    go.cookies.set("mb_google_admin", "1", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 })
    return go
  }
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  if (error || !isAdminEmail(data.user?.email)) {
    await supabase.auth.signOut({ scope: "local" }).catch(() => null)
    return NextResponse.redirect(new URL("/team?e=google", req.url), 303)
  }
  const res = NextResponse.redirect(new URL("/admin/stores", req.url), 303)
  res.cookies.delete("mb_google_admin")
  return res
}
