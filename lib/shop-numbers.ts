import "server-only"
import { stripe, SHOP_PLANS } from "@/lib/stripe"

// Marvberry Shop's money, straight from Stripe: every store owner's subscription (they carry the store's id).
export type ShopNumbers = { ok: boolean; paying: number; pastDue: number; mrrCents: number; byPlan: Record<string, number>; cancelling: number; agentsCancelling: number }

const planOf = (cents: number, yearly: boolean) => {
  for (const [, p] of Object.entries(SHOP_PLANS)) if ((yearly ? p.year : p.month) === cents) return p.name
  return "Other"
}

export async function shopNumbers(): Promise<ShopNumbers> {
  const out: ShopNumbers = { ok: true, paying: 0, pastDue: 0, mrrCents: 0, byPlan: {}, cancelling: 0, agentsCancelling: 0 }
  try {
    let n = 0
    for await (const sub of stripe().subscriptions.list({ status: "all", limit: 100 })) {
      if (++n > 2000) break
      // Cancelled but still on until the end of what they paid for.
      const ending = (sub.status === "active" || sub.status === "trialing") && !!(sub.cancel_at_period_end || sub.cancel_at)
      if (!sub.metadata?.store_id) { if (ending) out.agentsCancelling++; continue }
      if (ending) out.cancelling++
      const price = sub.items.data[0]?.price
      const cents = (price?.unit_amount ?? 0) * (sub.items.data[0]?.quantity ?? 1)
      const yearly = price?.recurring?.interval === "year"
      if (sub.status === "active" || sub.status === "trialing") {
        out.paying++
        out.mrrCents += yearly ? Math.round(cents / 12) : cents
        const name = planOf(price?.unit_amount ?? 0, yearly)
        out.byPlan[name] = (out.byPlan[name] ?? 0) + 1
      } else if (sub.status === "past_due" || sub.status === "unpaid") out.pastDue++
    }
  } catch (e) {
    console.error("[shop numbers]", e)
    out.ok = false
  }
  return out
}
