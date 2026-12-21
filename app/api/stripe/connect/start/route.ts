// A seller connects their own Stripe account to their Marvberry store (Stripe Connect).
import { NextResponse } from "next/server"
import { readToken } from "@/lib/store"

export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get("t")
  const data = readToken<{ st: string; x: number }>(t)
  const client = process.env.STRIPE_CONNECT_CLIENT_ID
  if (!data || !client) return new NextResponse("This link has expired. Ask Marvberry for a new one.", { status: 400 })
  const u = new URL("https://connect.stripe.com/oauth/authorize")
  u.searchParams.set("response_type", "code")
  u.searchParams.set("client_id", client)
  u.searchParams.set("scope", "read_write")
  u.searchParams.set("state", t!)
  u.searchParams.set("redirect_uri", `${new URL(req.url).origin}/api/stripe/connect/callback`)
  return NextResponse.redirect(u.toString(), 303)
}
