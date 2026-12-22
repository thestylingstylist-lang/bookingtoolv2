import { NextResponse } from "next/server"
import { OWNER_COOKIE } from "@/lib/store"

export async function POST(req: Request) {
  const res = NextResponse.redirect(new URL("/shop/login", req.url), 303)
  res.cookies.delete(OWNER_COOKIE)
  return res
}
