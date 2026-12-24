"use client"

// A calm order form, like an invoice: who it's for, the lines, the total. Same details checkout asks for.
import { useState } from "react"
import SaveButton from "@/app/save-button"

type P = { id: string; title: string; cents: number }
const money = (c: number) => `$${(c / 100).toFixed(2)}`
const field = "w-full rounded-[12px] border border-[#E3DFD9] bg-white px-3.5 py-2.5 text-[14px] text-lxink outline-none focus:border-lxink"
const lab = "grid gap-1.5 text-[12px] text-lxsoft"

export default function OrderForm({ products, action }: { products: P[]; action: (f: FormData) => void }) {
  const [lines, setLines] = useState([{ id: "", qty: 1, name: "", price: "" }])
  const [sameBilling, setSame] = useState(true)
  const set = (i: number, k: string, v: string | number) => setLines(lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)))
  const each = (l: (typeof lines)[number]) => (l.id === "custom" ? Math.round((parseFloat(l.price) || 0) * 100) : products.find((p) => p.id === l.id)?.cents ?? 0)
  const total = lines.reduce((a, l) => a + each(l) * (l.qty || 0), 0)
  const addr = (p: string, title: string) => (
    <fieldset className="grid gap-3 sm:grid-cols-6">
      <legend className="mb-1.5 text-[12px] text-lxsoft">{title}</legend>
      <input name={`${p}_line1`} placeholder="Street address" className={field + " sm:col-span-4"} />
      <input name={`${p}_line2`} placeholder="Apt, suite (optional)" className={field + " sm:col-span-2"} />
      <input name={`${p}_city`} placeholder="City" className={field + " sm:col-span-3"} />
      <input name={`${p}_state`} placeholder="State" className={field + " sm:col-span-1"} />
      <input name={`${p}_zip`} placeholder="ZIP" className={field + " sm:col-span-2"} />
    </fieldset>
  )
  return (
    <form action={action} className="rounded-[22px] bg-white px-6 py-7 shadow-[0_10px_30px_rgba(31,30,28,.04)] sm:px-9">
      <h3 className="m-0 font-lux text-[26px] font-normal">New order</h3>
      <p className="m-0 mt-1 text-[13.5px] text-lxsoft">For a sale you made yourself, like at an event, or something you&rsquo;re sending someone.</p>

      <p className="m-0 mt-7 text-[11px] uppercase tracking-[.18em] text-[#8a857d]">Customer</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <label className={lab}>Name<input name="name" required className={field} /></label>
        <label className={lab}>Email<input name="email" type="email" required className={field} /></label>
        <label className={lab}>Phone<input name="phone" type="tel" className={field} /></label>
      </div>
      <div className="mt-4 grid gap-4">
        {addr("ship", "Shipping address (leave blank if nothing's mailed)")}
        <label className="flex items-center gap-2 text-[13.5px]"><input type="checkbox" checked={sameBilling} onChange={(e) => setSame(e.target.checked)} />Billing address is the same</label>
        {!sameBilling && addr("bill", "Billing address")}
        <input type="hidden" name="same_billing" value={sameBilling ? "1" : ""} />
      </div>

      <p className="m-0 mt-8 text-[11px] uppercase tracking-[.18em] text-[#8a857d]">Items</p>
      <div className="mt-2 hidden grid-cols-[1fr_90px_110px_110px_32px] gap-3 border-b border-[#EEEBE7] pb-2 text-[11px] text-[#a29d95] md:grid"><span>Product</span><span>Qty</span><span>Price</span><span className="text-right">Line total</span><span /></div>
      {lines.map((l, i) => (
        <div key={i} className="grid grid-cols-[1fr_70px] items-center gap-3 border-b border-[#EEEBE7] py-3 md:grid-cols-[1fr_90px_110px_110px_32px]">
          <div className="grid gap-2">
            <select name="line_product" value={l.id} onChange={(e) => set(i, "id", e.target.value)} className={field} required>
              <option value="">Choose a product…</option>
              {products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              <option value="custom">Something else…</option>
            </select>
            {l.id === "custom" && <input name="line_name" value={l.name} onChange={(e) => set(i, "name", e.target.value)} placeholder="What is it?" className={field} required />}
            {l.id !== "custom" && <input type="hidden" name="line_name" value="" />}
          </div>
          <input name="line_qty" type="number" min={1} value={l.qty} onChange={(e) => set(i, "qty", Math.max(1, parseInt(e.target.value) || 1))} className={field} aria-label="Quantity" />
          {l.id === "custom" ? <input name="line_price" inputMode="decimal" value={l.price} onChange={(e) => set(i, "price", e.target.value.replace(/[^0-9.]/g, ""))} placeholder="0.00" className={field} aria-label="Price" /> : <><input type="hidden" name="line_price" value="" /><span className="text-[14px] text-lxsoft">{l.id ? money(each(l)) : "—"}</span></>}
          <span className="hidden text-right text-[14px] md:block">{money(each(l) * l.qty)}</span>
          <button type="button" onClick={() => setLines(lines.length > 1 ? lines.filter((_, j) => j !== i) : lines)} aria-label="Remove this line" className="hidden h-8 w-8 place-items-center rounded-full text-lxsoft hover:bg-[#F4F2EF] md:grid">×</button>
        </div>
      ))}
      <button type="button" onClick={() => setLines([...lines, { id: "", qty: 1, name: "", price: "" }])} className="mt-3 text-[13.5px] text-lxink underline underline-offset-4">+ Add another item</button>

      <div className="mt-6 flex items-baseline justify-end gap-6 border-t border-lxink/15 pt-5">
        <span className="text-[12px] uppercase tracking-[.18em] text-[#8a857d]">Total</span>
        <span className="font-lux text-[34px] leading-none">{money(total)}</span>
      </div>

      <fieldset className="mt-7 grid gap-2.5">
        <legend className="mb-2 text-[11px] uppercase tracking-[.18em] text-[#8a857d]">Payment</legend>
        <label className="flex items-center gap-2.5 text-[14px]"><input type="radio" name="paid" value="yes" defaultChecked />They paid me already. Send them a receipt.</label>
        <label className="flex items-center gap-2.5 text-[14px]"><input type="radio" name="paid" value="no" />Not yet. Email them a link to pay.</label>
      </fieldset>
      <SaveButton className="mt-7 rounded-full bg-lxink px-7 py-3 text-[14px] text-white">Save the order</SaveButton>
    </form>
  )
}
