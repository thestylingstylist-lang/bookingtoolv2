import { formatInTimeZone } from "date-fns-tz"
import { usd } from "@/lib/store"
import { recentOrders } from "../overview"
import { ownerStore } from "../owner"
import Frame, { panel, hint } from "../frame"
import { shopTabs } from "../tabs"

export default async function Customers() {
  const store = await ownerStore()
  const orders = (await recentOrders(store, 100)) ?? []
  const by = new Map<string, { name: string; email: string; count: number; spent: number; last: Date }>()
  for (const o of orders) {
    const k = o.email || o.who
    const c = by.get(k) ?? { name: o.who, email: o.email, count: 0, spent: 0, last: o.when }
    c.count++; c.spent += o.total; if (o.when > c.last) c.last = o.when
    by.set(k, c)
  }
  const people = [...by.values()].sort((a, b) => b.last.getTime() - a.last.getTime())
  return (
    <Frame kicker="Shop" title="Customers" tabs={shopTabs("Customers")}>
      <div className={panel + " py-2"}>
        <div className="hidden grid-cols-[1.4fr_1.6fr_100px_120px_140px] gap-4 py-4 text-[11px] uppercase tracking-[.16em] text-[#8a857d] md:grid"><span>Name</span><span>Email</span><span>Orders</span><span>Spent</span><span>Last order</span></div>
        {people.length === 0 && <p className={hint + " border-t border-[#EEEBE7] py-5"}>{store.stripe_account_id ? "No customers yet. Everyone who buys from you shows up here." : "Connect your payments in Settings, and your customers show up here."}</p>}
        {people.map((c) => (
          <div key={c.email || c.name} className="grid gap-1 border-t border-[#EEEBE7] py-4 text-[14px] md:grid-cols-[1.4fr_1.6fr_100px_120px_140px] md:items-center md:gap-4">
            <span className="font-medium">{c.name}</span>
            <span className="text-lxsoft">{c.email ? <a href={`mailto:${c.email}`} className="text-lxsoft">{c.email}</a> : "—"}</span>
            <span>{c.count}</span>
            <span>{usd(c.spent)}</span>
            <span className="text-lxsoft">{formatInTimeZone(c.last, "America/New_York", "MMM d, yyyy")}</span>
          </div>
        ))}
      </div>
    </Frame>
  )
}
