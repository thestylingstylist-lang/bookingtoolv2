"use server"

import { revalidatePath } from "next/cache"
import { stripe } from "@/lib/stripe"
import { ownerStore } from "../owner"

// A discount code on her own Stripe: a percent or dollar amount off, used at her checkout.
export async function createDiscount(form: FormData) {
  const store = await ownerStore()
  if (!store.stripe_account_id) return
  const acct = { stripeAccount: store.stripe_account_id }
  const code = String(form.get("code") ?? "").trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 30)
  const kind = form.get("kind") === "amount" ? "amount" : "percent"
  const n = parseFloat(String(form.get("value") ?? ""))
  if (!code || !(n > 0) || (kind === "percent" && n > 100)) return
  const s = stripe()
  const coupon = await s.coupons.create(kind === "percent" ? { percent_off: n, duration: "once", name: code } : { amount_off: Math.round(n * 100), currency: "usd", duration: "once", name: code }, acct)
  await s.promotionCodes.create({ promotion: { type: "coupon", coupon: coupon.id }, code, metadata: { label: kind === "percent" ? `${n}% off` : `$${n.toFixed(2)} off` } }, acct)
  revalidatePath("/shop/manage/discounts")
}

export async function endDiscount(id: string) {
  const store = await ownerStore()
  if (!store.stripe_account_id) return
  await stripe().promotionCodes.update(id, { active: false }, { stripeAccount: store.stripe_account_id })
  revalidatePath("/shop/manage/discounts")
}
