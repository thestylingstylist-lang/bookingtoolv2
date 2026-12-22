// The owner's sign-in link: check it, remember them for 30 days, open their store's editor.
import { NextResponse } from "next/server"
import { readToken, signToken, OWNER_COOKIE } from "@/lib/store"

export async function GET(req: Request) {
  const t = readToken<{ st: string; e: string; x: number }>(new URL(req.url).searchParams.get("t"))
  if (!t?.st) return NextResponse.redirect(new URL("/shop/login?expired=1", req.url), 303)
  const res = NextResponse.redirect(new URL("/shop/manage", req.url), 303)
  res.cookies.set(OWNER_COOKIE, signToken({ st: t.st, e: t.e, x: Date.now() + 30 * 86400000 }), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 30 * 86400 })
  return res
}
