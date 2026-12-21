// The sign-in link from the email: check it, remember the member for 30 days, open the members' area.
import { NextResponse } from "next/server"
import { readToken, signToken, memberCookie } from "@/lib/store"

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const t = readToken<{ s: string; e: string; x: number }>(new URL(req.url).searchParams.get("t"))
  if (!t || t.s !== slug) return NextResponse.redirect(new URL(`/store/${slug}/members?expired=1`, req.url), 303)
  const res = NextResponse.redirect(new URL(`/store/${slug}/members`, req.url), 303)
  res.cookies.set(memberCookie(slug), signToken({ s: slug, e: t.e, x: Date.now() + 30 * 86400000 }), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 30 * 86400 })
  return res
}
