// The owner's sign-in link: check it, remember them for 30 days, open their store's editor.
import { NextResponse } from "next/server"
import { readToken, signToken, OWNER_COOKIE } from "@/lib/store"

export async function GET(req: Request) {
  const t = readToken<{ st: string; e: string; x: number }>(new URL(req.url).searchParams.get("t"))
  if (!t?.st) return NextResponse.redirect(new URL("/shop/login?expired=1", req.url), 303)
  // Two-step sign-in, if she turned it on, asks for her code next.
  const { afterFirstStep } = await import("@/lib/owner-2fa")
  const next = await afterFirstStep(t.st, t.e)
  const res = NextResponse.redirect(new URL(next.to, req.url), 303)
  res.cookies.set(...next.cookie)
  void OWNER_COOKIE; void signToken
  return res
}
