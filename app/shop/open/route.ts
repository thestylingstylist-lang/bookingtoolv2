// A link in a Marvberry email: open the owner's back office with Support or Feedback already open.
// It remembers where she was headed for 30 minutes, so it still opens after she signs in.
import { NextResponse } from "next/server"

export async function GET(req: Request) {
  const to = new URL(req.url).searchParams.get("to")
  const res = NextResponse.redirect(new URL("/shop/manage", req.url), 303)
  if (to === "help" || to === "feedback") res.cookies.set("mb_open", to, { path: "/", maxAge: 1800, sameSite: "lax", secure: true })
  return res
}
