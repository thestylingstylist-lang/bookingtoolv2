// Team: everyone who signed up for a Marvberry store: paying, card saved for opening day, or email only.
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { isAdminEmail } from "@/lib/admin"
import { stripe } from "@/lib/stripe"

export const dynamic = "force-dynamic"
type Row = { id: string; name: string; email: string; business: string; joined: string; status: "paying" | "card" | "started" | "email"; ref: string; store: string; amount: string }
const LABEL: Record<Row["status"], string> = { paying: "Paying", card: "Card saved", started: "Started, no card yet", email: "Email only" }
const ORDER: Row["status"][] = ["paying", "card", "started", "email"]

export default async function Signups({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) redirect("/team")
  const { s: only } = await searchParams
  const rows: Row[] = []
  let error = ""
  try {
    const sc = stripe()
    const subs = new Map<string, string>()
    for await (const sub of sc.subscriptions.list({ status: "active", limit: 100 })) {
      if (sub.metadata?.product !== "marvberry_shop" && sub.metadata?.kind !== "shop_owner") continue
      const c = typeof sub.customer === "string" ? sub.customer : sub.customer.id
      const it = sub.items.data[0]?.price
      subs.set(c, it?.unit_amount ? `$${(it.unit_amount / 100).toFixed(2)}/${it.recurring?.interval ?? "month"}` : "")
    }
    const seen = new Set<string>()
    for await (const c of sc.customers.search({ query: "metadata['product']:'marvberry_shop'", limit: 100 })) {
      seen.add(c.id)
      const m = c.metadata ?? {}
      const status: Row["status"] = subs.has(c.id) ? "paying" : m.waitlist === "held" ? "card" : m.waitlist === "holding" ? "started" : "email"
      rows.push({ id: c.id, name: c.name ?? "", email: c.email ?? "", business: m.business ?? "", joined: m.joined || new Date(c.created * 1000).toISOString().slice(0, 10), status, ref: m.ref_name ?? "", store: "", amount: subs.get(c.id) ?? "" })
    }
    // Store owners paying by plan who signed up another way.
    for (const [cid, amount] of subs) if (!seen.has(cid)) {
      const c = await sc.customers.retrieve(cid)
      if (!("deleted" in c && c.deleted)) rows.push({ id: cid, name: c.name ?? "", email: c.email ?? "", business: c.metadata?.business ?? "", joined: new Date(c.created * 1000).toISOString().slice(0, 10), status: "paying", ref: "", store: "", amount })
    }
    const { data: stores } = await createAdminClient().from("stores").select("name, owner_email")
    const byEmail = new Map((stores ?? []).filter((x) => x.owner_email).map((x) => [String(x.owner_email).toLowerCase(), x.name as string]))
    for (const r of rows) r.store = byEmail.get(r.email.toLowerCase()) ?? ""
  } catch (e) { console.error("[signups]", e); error = "Couldn't read the sign-ups from Stripe just now. Try again in a minute." }

  rows.sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || b.joined.localeCompare(a.joined))
  const count = (k: Row["status"]) => rows.filter((r) => r.status === k).length
  const shown = only && ORDER.includes(only as Row["status"]) ? rows.filter((r) => r.status === only) : rows
  const csv = "data:text/csv;charset=utf-8," + encodeURIComponent(["Name,Email,Business,Status,Joined,Store,Invited by", ...shown.map((r) => [r.name, r.email, r.business, LABEL[r.status], r.joined, r.store, r.ref].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n"))

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Sign-ups</h1>
      <p className="mt-2 text-sm text-neutral-600">Everyone who signed up for a store, newest first in each group.</p>
      {error && <p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{error}</p>}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ORDER.map((k) => (
          <a key={k} href={only === k ? "?" : `?s=${k}`} className={"rounded-xl p-4 no-underline " + (only === k ? "bg-neutral-900 text-white" : "bg-white text-neutral-900 shadow-sm")}>
            <b className="block text-2xl font-semibold">{count(k)}</b><span className="text-xs opacity-70">{LABEL[k]}</span>
          </a>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between"><p className="m-0 text-sm text-neutral-600">{shown.length} {only ? LABEL[only as Row["status"]].toLowerCase() : "in all"}</p><a href={csv} download="marvberry-signups.csv" className="text-sm underline">Download as a spreadsheet</a></div>
      <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-neutral-500"><tr><th className="p-3 font-medium">Name</th><th className="p-3 font-medium">Business</th><th className="p-3 font-medium">Status</th><th className="p-3 font-medium">Joined</th><th className="p-3 font-medium">Store</th></tr></thead>
          <tbody className="divide-y">
            {shown.map((r) => (
              <tr key={r.id}>
                <td className="p-3"><b className="block font-medium">{r.name || "No name"}</b><a href={`mailto:${r.email}`} className="text-xs text-neutral-500">{r.email}</a></td>
                <td className="p-3">{r.business}{r.ref && <span className="block text-xs text-neutral-500">Invited by {r.ref}</span>}</td>
                <td className="p-3">{LABEL[r.status]}{r.amount && <span className="block text-xs text-neutral-500">{r.amount}</span>}</td>
                <td className="p-3 whitespace-nowrap">{r.joined}</td>
                <td className="p-3">{r.store || <span className="text-neutral-400">Not built yet</span>}</td>
              </tr>
            ))}
            {!shown.length && !error && <tr><td colSpan={5} className="p-6 text-center text-neutral-500">Nobody here yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </main>
  )
}
