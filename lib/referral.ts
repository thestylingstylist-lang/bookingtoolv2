import "server-only"
// Marvberry Shop referrals: an owner shares her link; each friend who opens a store and stays two paid months earns her one free month.
import { stripe } from "@/lib/stripe"
import { createAdminClient } from "@/lib/supabase/admin"
import { sendEmail } from "@/lib/email"

export const FREE_MONTH_CENTS = 999

// The owner's own Marvberry customer (the one her plan bills), made if she hasn't paid yet so the credit waits for her.
async function ownerCustomer(storeId: string, email: string) {
  const s = stripe()
  const found = (await s.customers.list({ email, limit: 20 })).data.find((c) => c.metadata?.store_id === storeId)
  return found ?? s.customers.create({ email, metadata: { store_id: storeId, kind: "shop_owner" } })
}

// One free month per friend, only once even if Stripe tells us twice. friendSub = the friend's subscription.
export async function creditReferrer(storeId: string, friendSub: string, friend: string) {
  const { data: store } = await createAdminClient().from("stores").select("id, name, owner_email").eq("id", storeId).maybeSingle()
  const email = (store?.owner_email ?? "").toLowerCase()
  if (!store || !email) return
  const s = stripe()
  const c = await ownerCustomer(store.id, email)
  const past = await s.customers.listBalanceTransactions(c.id, { limit: 100 })
  if (past.data.some((t) => t.metadata?.friend_sub === friendSub)) return
  await s.customers.createBalanceTransaction(c.id, { amount: -FREE_MONTH_CENTS, currency: "usd", description: `Free month: ${friend || "a friend"} stayed two months`, metadata: { kind: "referral", friend_sub: friendSub, friend: friend.slice(0, 200) } })
  await sendEmail({
    to: email,
    subject: "You earned a free month of Marvberry",
    html: `<p>Thank you for sharing Marvberry.</p><p>${friend ? `${friend}` : "A friend you invited"} has been with Marvberry for two months now, so your next month is on us. It comes off your next payment on its own.</p>`,
    text: `Thank you for sharing Marvberry. ${friend ? `${friend}` : "A friend you invited"} has been with Marvberry for two months now, so your next month is on us. It comes off your next payment on its own.`,
    fromName: "Marvberry Shop",
  }).catch(() => null)
}

// How many friends have opened a store through her link.
export async function referralCount(storeId: string, email: string): Promise<number> {
  try {
    const s = stripe()
    const c = (await s.customers.list({ email, limit: 20 })).data.find((x) => x.metadata?.store_id === storeId)
    if (!c) return 0
    return (await s.customers.listBalanceTransactions(c.id, { limit: 100 })).data.filter((t) => t.metadata?.kind === "referral").length
  } catch { return 0 }
}
