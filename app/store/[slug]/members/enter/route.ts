// Links from email: a sign-in link, or the one-time "confirm your account" link. Either way, they're in for 30 days.
import { NextResponse } from "next/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { readToken, signToken, memberCookie, storeBySlug } from "@/lib/store"

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const t = readToken<{ s: string; e: string; x: number; n?: string; h?: string; to?: string }>(new URL(req.url).searchParams.get("t"))
  if (!t || t.s !== slug) return NextResponse.redirect(new URL(`/store/${slug}/members?expired=1`, req.url), 303)
  if (t.h) {
    const store = await storeBySlug(slug)
    if (store) {
      const { error } = await createAdminClient().from("store_members").upsert({ store_id: store.id, email: t.e, ...(t.n ? { name: t.n } : {}), password_hash: t.h, last_seen: new Date().toISOString() }, { onConflict: "store_id,email" })
      if (error) console.error("[member confirm]", error)
    }
  }
  // to: "account", or "lib:<product id>" to land on that download.
  const lib = t.to?.startsWith("lib:") && /^[0-9a-f-]{36}$/i.test(t.to.slice(4)) ? `/store/${slug}/library/${t.to.slice(4)}` : null
  const res = NextResponse.redirect(new URL(lib ?? (t.to === "account" ? `/store/${slug}/account` : `/store/${slug}/members${t.h ? "?welcome=1" : ""}`), req.url), 303)
  res.cookies.set(memberCookie(slug), signToken({ s: slug, e: t.e, x: Date.now() + 30 * 86400000 }), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 30 * 86400 })
  return res
}
