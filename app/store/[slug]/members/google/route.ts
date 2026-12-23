// Continue with Google: Google confirms who they are, we sign them into this store's members' area,
// and close the Google session straight away so it's never a Marvberry sign-in.
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { storeBySlug, signToken, memberCookie } from "@/lib/store"

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const url = new URL(req.url)
  const back = (q: string) => NextResponse.redirect(new URL(`/store/${slug}/members${q}`, req.url), 303)
  const store = await storeBySlug(slug)
  if (!store) return back("")
  const supabase = await createClient()
  const code = url.searchParams.get("code")
  if (!code) {
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${url.origin}/store/${slug}/members/google`, queryParams: { prompt: "select_account" } } })
    if (error || !data.url) { console.error("[member google]", error); return back("?e=google") }
    const go = NextResponse.redirect(data.url, 303)
    // If Google's return lands on the home page instead, this tells the site which store to finish in.
    go.cookies.set("mb_google_next", url.searchParams.get("next") === "account" ? "account" : "members", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 })
    go.cookies.set("mb_google_store", slug, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 })
    return go
  }
  const { data, error } = await supabase.auth.exchangeCodeForSession(code)
  const email = data.user?.email?.toLowerCase()
  const name = (data.user?.user_metadata?.full_name as string | undefined) ?? null
  await supabase.auth.signOut({ scope: "local" }).catch(() => null)
  if (error || !email) { console.error("[member google]", error); return back("?e=google") }
  await createAdminClient().from("store_members").upsert({ store_id: store.id, email, ...(name ? { name } : {}), last_seen: new Date().toISOString() }, { onConflict: "store_id,email" })
  const to = req.headers.get("cookie")?.match(/(?:^|;\s*)mb_google_next=account/) ? "account" : "members"
  const res = NextResponse.redirect(new URL(`/store/${slug}/${to}`, req.url), 303)
  res.cookies.delete("mb_google_store")
  res.cookies.delete("mb_google_next")
  res.cookies.set(memberCookie(slug), signToken({ s: slug, e: email, x: Date.now() + 30 * 86400000 }), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 30 * 86400 })
  return res
}
