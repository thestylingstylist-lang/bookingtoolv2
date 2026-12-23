import { formatInTimeZone } from "date-fns-tz"
import { usd } from "@/lib/store"
import { recentOrders } from "../overview"
import { ownerStore } from "../owner"

export default async function Orders() {
  const store = await ownerStore()
  const orders = await recentOrders(store)
  return (
    <div className="px-6 py-8 sm:px-10">
      <h1 className="m-0 font-lux text-[38px] font-normal">Orders</h1>
      {orders === null ? <p className="mt-6 text-sm text-lxsoft">Connect Stripe in <a href="/shop/manage/settings" className="text-lxink">Settings</a> and your orders show up here.</p> : (
        <div className="mt-8 border-y border-lxhair">
          <div className="hidden grid-cols-[180px_1fr_2fr_120px_160px] gap-4 border-b border-lxhair py-3 text-[11px] uppercase tracking-[.16em] text-lxsoft md:grid"><span>Date</span><span>Customer</span><span>Items</span><span>Total</span><span>Status</span></div>
          {orders.length === 0 && <p className="py-6 text-sm text-lxsoft">No orders yet. They&rsquo;ll appear here the moment someone buys.</p>}
          {orders.map((o) => (
            <div key={o.id} className="grid gap-1 border-b border-lxhair py-4 text-sm last:border-0 md:grid-cols-[180px_1fr_2fr_120px_160px] md:gap-4">
              <span className="text-lxsoft">{formatInTimeZone(o.when, "America/New_York", "MMM d, h:mm a")}</span>
              <span className="font-medium">{o.who}</span>
              <span>{o.items}</span>
              <span>{usd(o.total)}</span>
              <span className="text-lxsoft">{o.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
