// Stripe sends the seller back here after they approve; their account is saved on their store.
import { NextResponse } from "next/server"
import { stripe } from "@/lib/stripe"
import { createAdminClient } from "@/lib/supabase/admin"
import { readToken } from "@/lib/store"

export async function GET(req: Request) {
  const url = new URL(req.url)
  const data = readToken<{ st: string; x: number }>(url.searchParams.get("state"))
  const code = url.searchParams.get("code")
  if (!data || !code) return new NextResponse("Stripe wasn't connected. Ask Marvberry for a new link.", { status: 400 })
  try {
    const tok = await stripe().oauth.token({ grant_type: "authorization_code", code })
    const admin = createAdminClient()
    await admin.from("stores").update({ stripe_account_id: tok.stripe_user_id }).eq("id", data.st)
    const { data: s } = await admin.from("stores").select("slug").eq("id", data.st).maybeSingle()
    return NextResponse.redirect(new URL(`/store/${s?.slug ?? ""}?connected=1`, req.url), 303)
  } catch (e) {
    console.error("[connect]", e)
    return new NextResponse("Stripe wasn't connected. Ask Marvberry for a new link.", { status: 400 })
  }
}
