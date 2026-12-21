import { NextResponse } from "next/server"
import { memberCookie } from "@/lib/store"

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const res = NextResponse.redirect(new URL(`/store/${slug}`, req.url), 303)
  res.cookies.delete(memberCookie(slug))
  return res
}
