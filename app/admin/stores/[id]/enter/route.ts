// Marvberry admin: open a client's store back office without needing their email. Lasts 8 hours.
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/admin"
import { storeById, signToken, OWNER_COOKIE } from "@/lib/store"

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) return NextResponse.redirect(new URL("/login", req.url), 303)
  const store = await storeById(id)
  if (!store?.owner_email) return NextResponse.redirect(new URL(`/admin/stores/${id}`, req.url), 303)
  const res = NextResponse.redirect(new URL("/shop/manage", req.url), 303)
  res.cookies.set(OWNER_COOKIE, signToken({ st: store.id, e: store.owner_email.toLowerCase(), x: Date.now() + 8 * 3600000 }), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 8 * 3600 })
  return res
}
