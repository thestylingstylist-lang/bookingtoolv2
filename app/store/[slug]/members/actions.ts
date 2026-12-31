"use server"

import { cookies, headers } from "next/headers"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { sendEmail } from "@/lib/email"
import { hashPassword, checkPassword } from "@/lib/member-auth"
import { storeBySlug, signToken, readToken, memberCookie } from "@/lib/store"

type State = { error?: string; sent?: boolean; ok?: string } | null
const db = () => createAdminClient()
const where = (slug: string, form: FormData) => `/store/${slug}/${form.get("next") === "account" ? "account" : "members"}`
const okEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

async function origin() {
  const h = await headers()
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`
}

export async function signMemberIn(slug: string, email: string) {
  ;(await cookies()).set(memberCookie(slug), signToken({ s: slug, e: email, x: Date.now() + 30 * 86400000 }), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 30 * 86400 })
}

// Sign in with email and password.
export async function memberSignIn(slug: string, _prev: State, form: FormData): Promise<State> {
  const email = String(form.get("email") ?? "").trim().toLowerCase()
  const pw = String(form.get("password") ?? "")
  const store = await storeBySlug(slug)
  if (!store) return { error: "This store isn't available." }
  if (!okEmail(email) || !pw) return { error: "Enter your email and password." }
  const { data, error } = await db().from("store_members").select("password_hash").eq("store_id", store.id).eq("email", email).maybeSingle()
  if (error) console.error("[member sign-in]", error)
  const hash = (data as { password_hash?: string } | null)?.password_hash
  // People who joined with Google, or who were added when they paid at checkout, have no password.
  // Tell them plainly how to get in, instead of saying the password is wrong.
  if (data && !hash) return { error: "This email doesn\u2019t have a password. If you joined with Google, tap \u201cContinue with Google\u201d. Otherwise tap \u201cForgot password\u201d and we\u2019ll email you a link to get in." }
  if (!checkPassword(pw, hash)) return { error: "That email and password don't match. Try again, or use \u201cForgot password\u201d." }
  await signMemberIn(slug, email)
  redirect(where(slug, form))
}

// Create an account: one email to confirm it's really them, then they're in. After that, just the password.
export async function memberSignUp(slug: string, _prev: State, form: FormData): Promise<State> {
  const name = String(form.get("name") ?? "").trim().slice(0, 80)
  const email = String(form.get("email") ?? "").trim().toLowerCase()
  const pw = String(form.get("password") ?? "")
  const store = await storeBySlug(slug)
  if (!store) return { error: "This store isn't available." }
  if (!name) return { error: "Enter your name." }
  if (!okEmail(email)) return { error: "Enter a valid email address." }
  if (pw.length < 8) return { error: "Choose a password of at least 8 characters." }
  const { data, error } = await db().from("store_members").select("password_hash").eq("store_id", store.id).eq("email", email).maybeSingle()
  if (error) { console.error("[member sign-up]", error); return { error: "Accounts aren't open yet. Please try again soon." } }
  if ((data as { password_hash?: string } | null)?.password_hash) return { error: "You already have an account. Sign in instead." }
  const t = signToken({ s: slug, e: email, n: name, h: hashPassword(pw), to: form.get("next") === "account" ? "account" : "members", x: Date.now() + 24 * 3600000 })
  const link = `${await origin()}/store/${slug}/members/enter?t=${encodeURIComponent(t)}`
  await sendEmail({
    to: email,
    subject: `Confirm your account with ${store.name}`,
    html: `<p>Hi ${name.split(" ")[0].replace(/[<>&]/g, "")},</p><p>Tap below to confirm it&rsquo;s you, and you&rsquo;re in. You only do this once. After that, just sign in with your password.</p><p><a href="${link}" style="display:inline-block;background:#22201D;color:#fff;padding:12px 24px;text-decoration:none">Confirm my account</a></p><p style="color:#888;font-size:13px">This link works for 24 hours.</p>`,
    text: `Confirm your account with ${store.name}: ${link}\n\nYou only do this once. After that, just sign in with your password.`,
    fromName: store.name,
    ...(store.contact_email ? { replyTo: store.contact_email } : {}),
  })
  return { sent: true }
}

// Account: change their name or password.
export async function saveAccount(slug: string, _prev: State, form: FormData): Promise<State> {
  const store = await storeBySlug(slug)
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(slug))?.value)
  if (!store || !me || me.s !== slug) return { error: "Please sign in again." }
  const name = String(form.get("name") ?? "").trim().slice(0, 80)
  const pw = String(form.get("password") ?? "")
  if (pw && pw.length < 8) return { error: "Choose a password of at least 8 characters." }
  const row: Record<string, string> = { store_id: store.id, email: me.e }
  if (name) row.name = name
  if (pw) row.password_hash = hashPassword(pw)
  const { error } = await db().from("store_members").upsert(row, { onConflict: "store_id,email" })
  if (error) { console.error("[member account]", error); return { error: "That didn't save. Please try again." } }
  // So the name in the menu updates straight away.
  revalidatePath(`/store/${slug}/members`, "layout")
  return { ok: pw ? "Saved. Your new password is set." : "Saved." }
}

// A member adds, changes or stops their monthly gift. 0 stops it. Nothing is charged until their next renewal.
export async function setMyGift(slug: string, form: FormData) {
  const { stripe } = await import("@/lib/stripe")
  const { memberGift } = await import("@/lib/store")
  const store = await storeBySlug(slug)
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(slug))?.value ?? null)
  const back = (q: string) => redirect(`/store/${slug}/members/account${q}`)
  if (!store?.stripe_account_id || !store.allow_gift || !me || me.s !== slug) return back("")
  const amount = Math.round(parseFloat(String(form.get("gift") ?? "").replace(/[^0-9.]/g, "")) * 100) || 0
  if (amount !== 0 && (amount < 50 || amount > 1000000)) return back("?gift=small")
  const g = await memberGift(store, me.e)
  // One-time members with no gift yet confirm their card on checkout to start one.
  if (!g) return amount ? redirect(`/store/${slug}/checkout?give=${amount}`) : back("")
  const s = stripe()
  const acct = { stripeAccount: store.stripe_account_id }
  const memberItem = g.sub.items.data.find((i) => i.id !== g.item?.id)
  const rec = memberItem?.price.recurring ? { interval: memberItem.price.recurring.interval, interval_count: memberItem.price.recurring.interval_count } : { interval: "month" as const, interval_count: 1 }
  try {
    if (amount === 0) {
      // A gift on its own (one-time members) ends with its subscription; otherwise just the gift comes off.
      if (g.item && g.sub.items.data.length === 1) await s.subscriptions.cancel(g.sub.id, {}, acct)
      else if (g.item) await s.subscriptionItems.del(g.item.id, { proration_behavior: "none" }, acct)
    } else if (g.item && g.giftProduct) {
      await s.subscriptionItems.update(g.item.id, { price_data: { currency: "usd", product: g.giftProduct, unit_amount: amount, recurring: rec }, proration_behavior: "none" }, acct)
    } else {
      const prod = await s.products.create({ name: "Monthly gift" }, acct)
      await s.subscriptionItems.create({ subscription: g.sub.id, price_data: { currency: "usd", product: prod.id, unit_amount: amount, recurring: rec }, proration_behavior: "none" }, acct)
    }
    if (amount || g.sub.items.data.length > 1) await s.subscriptions.update(g.sub.id, { metadata: { ...g.sub.metadata, gift: amount ? String(amount) : "" } }, acct)
    if (amount > 0 && g.cents === 0) {
      const { sendCommunityEmail } = await import("@/lib/community-mail")
      await sendCommunityEmail(store, "gifter", me.e, {}, { url: `${await origin()}/store/${slug}/community`, label: "Step inside" }).catch(() => null)
    }
  } catch (e) {
    console.error("[member gift]", e)
    return back("?gift=error")
  }
  return back(amount ? "?gift=saved" : "?gift=stopped")
}
