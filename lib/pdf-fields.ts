// Shared between the PDF template editor and the offer form: what a blank on a
// PDF is, and which ones Marvberry fills on its own.

export type PdfField = {
  id: string
  key: string // an AUTO key below, or "custom:<label>"
  label: string
  page: number // 0-based
  x: number // fractions of the page, from the top left
  y: number
  w: number
  h: number
  size: number // font size in points
  cover: boolean // white out what's printed underneath first, e.g. "(client's name)"
}

export const PDF_AUTO: { key: string; label: string }[] = [
  { key: "date", label: "Today’s date" },
  { key: "client_name", label: "Client name" },
  { key: "client_address", label: "Client address" },
  { key: "client_email", label: "Client email" },
  { key: "client_phone", label: "Client phone" },
  { key: "agent_name", label: "Your name" },
  { key: "brokerage", label: "Your brokerage" },
  { key: "property_address", label: "Property address" },
  { key: "offer_amount", label: "Offer amount" },
  { key: "deposit", label: "Deposit" },
  { key: "down_payment", label: "Down payment" },
  { key: "financing", label: "Financing" },
  { key: "contingencies", label: "Contingencies" },
  { key: "closing_date", label: "Closing date" },
  { key: "good_until", label: "Offer good until" },
  { key: "listing_agent", label: "Seller’s agent’s name" },
  // The buyer's details, on forms that ask for them
  { key: "financing_yes", label: "Contingent on financing: YES box" },
  { key: "financing_no", label: "Contingent on financing: NO box" },
  { key: "financing_amount", label: "Amount of financing" },
  { key: "lender", label: "Mortgage company" },
  { key: "annual_income", label: "Total annual compensation" },
  { key: "employment_length", label: "Length of employment" },
  { key: "net_worth", label: "Estimated net worth" },
  { key: "liquid_assets", label: "Liquid assets" },
  { key: "attorney_name", label: "Buyer’s attorney name" },
  { key: "attorney_email", label: "Buyer’s attorney email" },
  { key: "attorney_phone", label: "Buyer’s attorney phone" },
  // Agreements
  { key: "end_date", label: "Agreement end date" },
  { key: "commission", label: "Commission" },
  { key: "exclusive", label: "Exclusive or non-exclusive" },
  { key: "broker_name", label: "Your broker’s name" },
]

// Signatures and signing dates: written in when each person signs, not before.
export const PDF_SIGN: { key: string; label: string }[] = [
  { key: "sig_client", label: "Client’s signature" },
  { key: "sig_client_date", label: "Client’s signing date" },
  { key: "sig_agent", label: "Your signature" },
  { key: "sig_agent_date", label: "Your signing date" },
  { key: "sig_broker", label: "Broker’s signature" },
  { key: "sig_broker_date", label: "Broker’s signing date" },
]
export const isSignKey = (key: string) => key.startsWith("sig_")

// Buyer details typed in for each offer (by the agent, or by Diana from the client's documents).
// Amount of financing and the YES/NO boxes are worked out from the price, down payment and financing.
export const BUYER_FIELDS: { key: string; label: string; money?: boolean; hint?: string }[] = [
  { key: "lender", label: "Mortgage company", hint: "Cash, or the lender’s name" },
  { key: "annual_income", label: "Total annual compensation", money: true },
  { key: "employment_length", label: "Length of employment", hint: "e.g. 6 years" },
  { key: "net_worth", label: "Estimated net worth", money: true },
  { key: "liquid_assets", label: "Liquid assets", money: true },
  { key: "attorney_name", label: "Buyer’s attorney name" },
  { key: "attorney_email", label: "Buyer’s attorney email" },
  { key: "attorney_phone", label: "Buyer’s attorney phone" },
]
export const BUYER_KEYS = BUYER_FIELDS.map((b) => b.key)

export const isCustom = (key: string) => key.startsWith("custom:")
export const labelFor = (key: string) => (isCustom(key) ? key.slice(7) : [...PDF_AUTO, ...PDF_SIGN].find((a) => a.key === key)?.label ?? key)

// Custom blanks the agent fills in when sending, once each.
export function customBlanks(fields: PdfField[]): string[] {
  return [...new Set(fields.filter((f) => isCustom(f.key)).map((f) => f.key))]
}

// Guess a field from the wording printed on the form, like "(client's name)".
export function guessKey(text: string): string {
  const t = text.toLowerCase().replace(/[()’'.:]/g, " ").replace(/\s+/g, " ").trim()
  if (/buyer.?s? signature|client.?s? signature/.test(t)) return "sig_client"
  if (/broker.?s? signature/.test(t)) return "sig_broker"
  if (/agent.?s? signature/.test(t)) return "sig_agent"
  if (/seller.?s? agent|listing agent/.test(t)) return "listing_agent"
  if (/client.?s? name|buyer.?s? name/.test(t)) return "client_name"
  if (/offer amount|offer price|purchase price/.test(t)) return "offer_amount"
  if (t === "agent" || /agent name|^agent$/.test(t)) return "agent_name"
  if (/^address$|property address|property/.test(t)) return "property_address"
  if (/^date$/.test(t)) return "date"
  if (/current address/.test(t)) return "client_address"
  if (/deposit/.test(t)) return "deposit"
  if (/closing/.test(t)) return "closing_date"
  return `custom:${text.replace(/[()]/g, "").trim().replace(/^./, (c) => c.toUpperCase()).slice(0, 60)}`
}
