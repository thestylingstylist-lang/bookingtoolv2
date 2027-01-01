// Stripe sends the seller back here after they approve; their account is saved on their store.
import { NextResponse } from "next/server"
import { stripe } from "@/lib/stripe"
import { createAdminClient } from "@/lib/supabase/admin"
import { readToken } from "@/lib/store"

export async function GET(req: Request) {
  const url = new URL(req.url)
  const data = readToken<{ st: string; b?: string; x: number }>(url.searchParams.get("state"))
  // Started from the welcome questions: go back there; otherwise to Settings.
  const home = data?.b === "w" ? "/shop/welcome" : "/shop/manage/settings"
  const code = url.searchParams.get("code")
  // She cancelled or something went wrong: back to her Settings with a calm note, not an error page.
  if (!data || !code) return NextResponse.redirect(new URL(`${home}?stripe=again`, req.url), 303)
  try {
    const tok = await stripe().oauth.token({ grant_type: "authorization_code", code })
    const admin = createAdminClient()
    await admin.from("stores").update({ stripe_account_id: tok.stripe_user_id }).eq("id", data.st)
    return NextResponse.redirect(new URL(`${home}?stripe=connected`, req.url), 303)
  } catch (e) {
    console.error("[connect]", e)
    return NextResponse.redirect(new URL(`${home}?stripe=again`, req.url), 303)
  }
}
