// What a store's buyers can pay with, read from the owner's own Stripe settings.
// Marvberry can't switch these on for her (her Stripe is hers); it shows what's on and links to the switch.
import { stripe } from "@/lib/stripe"

export type PayMethod = { key: string; label: string; on: boolean | null; note: string }
const LIST: [string, string, string][] = [
  ["card", "Card", "Visa, Mastercard, Amex and debit cards"],
  ["cashapp", "Cash App Pay", "Members pay from their Cash App, no card needed"],
  ["apple_pay", "Apple Pay", "One tap on iPhone and Mac"],
  ["google_pay", "Google Pay", "One tap on Android and Chrome"],
]
export const STRIPE_METHODS_URL = "https://dashboard.stripe.com/settings/payment_methods"

export async function payMethods(account: string | null): Promise<PayMethod[] | null> {
  if (!account) return null
  try {
    const list = await stripe().paymentMethodConfigurations.list({ limit: 20 }, { stripeAccount: account })
    const cfg = (list.data.find((c) => c.is_default && c.active) ?? list.data.find((c) => c.active) ?? list.data[0]) as unknown as Record<string, { available?: boolean; display_preference?: { value?: string } } | undefined> | undefined
    return LIST.map(([key, label, note]) => {
      const m = cfg?.[key]
      return { key, label, note, on: m ? !!m.available && m.display_preference?.value !== "off" : null }
    })
  } catch (e) {
    console.error("[pay methods]", e)
    return LIST.map(([key, label, note]) => ({ key, label, note, on: null }))
  }
}
