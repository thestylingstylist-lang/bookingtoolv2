// Her service menu: what she offers, how long it takes, what it costs. Plus plans (services as a subscription)
// and the VIP and regular rules that give her best clients their own pricing.
import Link from "next/link"
import { ownerStore } from "../owner"
import Frame, { panel, hint, btn } from "../frame"
import { bookingTabs } from "../tabs"
import { services, plans, supplies, supplyBuys, loyaltyOf, rulesOf, placeOf, placesByService, PLACE_WORD, staff, DAYS, DEFAULT_HOURS, mins, CATEGORIES, type Service } from "@/lib/booking"
import { storeProducts, usd, lowAt, storeParts } from "@/lib/store"
import { saveService, deleteService, savePlan, deletePlan, saveLoyalty, saveRules, savePlace, saveSupply, bumpSupply, deleteSupply, restock } from "../booking/actions"
import SaveButton from "@/app/save-button"

export const dynamic = "force-dynamic"
const hm = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}` }

const field = "w-full rounded-[12px] border border-[#E3DFD9] bg-white px-3.5 py-2.5 text-[14px] text-lxink"
const lab = "grid gap-1.5 text-[12px] text-lxsoft"
const EVERY: Record<string, string> = { week: "a week", month: "a month", "3month": "every 3 months", year: "a year" }

export default async function Services({ searchParams }: { searchParams: Promise<{ c?: string; v?: string; edit?: string }> }) {
  const store = await ownerStore()
  const q = await searchParams
  const shop = storeParts(store.page).includes("shop")
  const [all, allPlans, products, kit] = await Promise.all([services(store.id, true), plans(store.id, true), shop ? storeProducts(store.id, true) : Promise.resolve([]), supplies(store.id)])
  const buys = q.v === "supplies" ? await supplyBuys(store.id) : []
  const monthAgo = Date.now() - 30 * 86400000
  const cats = [...new Set(all.map((s) => s.category))]
  const view = q.v === "plans" ? "plans" : q.v === "vip" ? "vip" : q.v === "supplies" ? "supplies" : q.v === "rules" ? "rules" : "menu"
  const R = rulesOf(store)
  const P = placeOf(store)
  const PS = placesByService(store)
  const crew = view === "rules" ? await staff(store) : []
  const cat = view === "menu" ? (q.c && cats.includes(q.c) ? q.c : cats[0]) : undefined
  const shown = all.filter((s) => s.category === cat)
  const editing = q.edit === "new" ? null : all.find((s) => s.id === q.edit) ?? allPlans.find((p) => p.id === q.edit)
  const low = [...kit.filter((k) => k.count <= k.low_at).map((k) => ({ id: k.id, title: k.name, category: k.category ?? "Supplies", stock: k.count })), ...products.filter((p) => p.stock != null && p.stock <= lowAt(p)).map((p) => ({ id: p.id, title: p.title, category: p.category ?? "For sale", stock: p.stock as number }))]
  const L = loyaltyOf(store)
  const pills = [
    ...cats.map((c) => ({ href: `?c=${encodeURIComponent(c)}`, label: c, on: view === "menu" && c === cat, count: all.filter((s) => s.category === c && s.active).length })),
    { href: "?v=plans", label: "Plans", on: view === "plans" },
    { href: "?v=vip", label: "VIP & regulars", on: view === "vip" },
    { href: "?v=rules", label: "Booking rules", on: view === "rules" },
    { href: "?v=supplies", label: "Inventory", on: view === "supplies", count: kit.filter((k) => k.count <= k.low_at).length || undefined, tone: "peach" as const },
  ]
  const action = view === "supplies" ? <Link href="?v=supplies&edit=new" className={btn}>+ Add an item</Link> : view === "plans"
    ? <Link href="?v=plans&edit=new" className={btn}>+ New plan</Link>
    : <span className="flex flex-wrap gap-2"><Link href="/shop/manage/services/import" className="inline-flex rounded-full bg-[#F1EFEC] px-5 py-2.5 text-[13.5px] text-lxink no-underline">Bring services over</Link><Link href={`?${cat ? `c=${encodeURIComponent(cat)}&` : ""}edit=new`} className={btn}>+ New service</Link></span>

  const serviceForm = (s: Service | null) => (
    <form action={saveService.bind(null, s?.id ?? null)} className={panel + " grid gap-4 py-6 sm:grid-cols-4"}>
      <h3 className="m-0 font-lux text-[26px] font-normal sm:col-span-4">{s ? s.name : "A new service"}</h3>
      <label className={lab + " sm:col-span-2"}>Name<input name="name" required defaultValue={s?.name ?? ""} placeholder="Classic lash set" className={field} /></label>
      <label className={lab + " sm:col-span-2"}>Type
        <input name="category" list="cats" defaultValue={s?.category ?? cat ?? "Hair"} className={field} />
        <datalist id="cats">{[...new Set([...cats, ...CATEGORIES])].map((c) => <option key={c} value={c} />)}</datalist>
      </label>
      <label className={lab + " sm:col-span-4"}>Service description<textarea name="description" rows={2} defaultValue={s?.description ?? ""} placeholder="Consultation, wash, cut and blowout." className={field} /></label>
      <div className={lab}>How long
        <div className="flex gap-2">
          <select name="hours" defaultValue={String(Math.floor((s?.minutes ?? 60) / 60))} className={field}>{Array.from({ length: 9 }, (_, i) => <option key={i} value={i}>{i} h</option>)}</select>
          <select name="minutes" defaultValue={String((s?.minutes ?? 60) % 60)} className={field}>{[0, 15, 30, 45].map((m) => <option key={m} value={m}>{m} m</option>)}</select>
        </div>
      </div>
      <label className={lab}>Price<input name="price" inputMode="decimal" defaultValue={s ? (s.price_cents / 100).toString() : ""} placeholder="$100" className={field} /></label>
      <label className={lab}>VIP price <span className="text-[11px]">(optional)</span><input name="vip_price" inputMode="decimal" defaultValue={s?.vip_price_cents != null ? (s.vip_price_cents / 100).toString() : ""} placeholder={L.vipOff ? `${L.vipOff}% off` : "Same price"} className={field} /></label>
      <div className={lab + " sm:col-span-4"}>Photo <span className="text-[11px]">(optional)</span>
        <div className="flex flex-wrap items-center gap-4">
          {s?.image_url && <img src={s.image_url} alt="" className="h-16 w-16 object-cover" />}
          <input type="file" name="photo" accept="image/*" className="text-[13px]" />
          {s?.image_url && <label className="flex items-center gap-2 text-[13px] text-lxink"><input type="checkbox" name="no_photo" className="h-4 w-4 accent-[#22201D]" />Remove the photo</label>}
        </div>
      </div>
      <label className={lab}>Deposit to book <span className="text-[11px]">(0 = pay at visit)</span><input name="deposit" inputMode="decimal" defaultValue={s ? (s.deposit_cents / 100).toString() : ""} placeholder="$0" className={field} /></label>
      <div className="grid gap-3 border-t border-[#ECE8E2] pt-4 sm:col-span-4 sm:grid-cols-3">
        <label className={lab}>Where it happens<select name="where" defaultValue={(s && PS[s.id]?.kind) || ""} className={field}>
          <option value="">Your usual place{P.kind ? ` (${PLACE_WORD[P.kind]})` : ""}</option>
          {Object.entries(PLACE_WORD).map(([k, l]) => <option key={k} value={k}>{l}, just for this one</option>)}
        </select></label>
        <label className={lab}>Address, if different<input name="where_address" defaultValue={(s && PS[s.id]?.address) || ""} placeholder="Only if it's somewhere else" className={field} /></label>
        <label className={lab}>Video link, if online<input name="where_link" defaultValue={(s && PS[s.id]?.link) || ""} placeholder="https://zoom.us/j/…" className={field} /></label>
        <p className={hint + " m-0 sm:col-span-3"}>Most services follow your usual place, set in Booking rules. Pick something else only when this one is different. Clients see it after they book.</p>
        <input type="hidden" name="where_note" value={(s && PS[s.id]?.note) || ""} />
      </div>
      <label className="flex items-center gap-2 text-[13px] text-lxink sm:col-span-4"><input type="checkbox" name="active" value="on" defaultChecked={s?.active ?? true} className="h-4 w-4 accent-[#22201D]"/>Clients can book this online</label>
      <input type="hidden" name="active" value="off" />
      <div className="flex items-center gap-4 sm:col-span-4">
        <SaveButton className={btn}>{s ? "Save" : "Add service"}</SaveButton>
        <Link href={`?c=${encodeURIComponent(cat ?? "")}`} className="text-[13px] text-lxsoft">Cancel</Link>
      </div>
    </form>
  )

  return (
    <Frame kicker="Booking" title="Services" tabs={bookingTabs("Services")} pills={pills} action={action}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid content-start gap-6">
          {view === "menu" && (q.edit === "new" || (editing && "minutes" in editing)) && serviceForm(q.edit === "new" ? null : (editing as Service))}
          {view === "menu" && (
            <section className={panel + " py-2"}>
              {shown.length === 0 && <div className="py-10 text-center"><p className="m-0 font-lux text-[24px] text-lxink">Your service menu starts here.</p><p className={hint + " mt-2"}>Add your first service: what it is, how long it takes and what it costs.</p></div>}
              {shown.map((s) => (
                <div key={s.id} className="flex flex-wrap items-center gap-4 border-b border-[#EEEBE6] py-5 last:border-0">
                  <div className="min-w-0 flex-1">
                    {s.image_url && <img src={s.image_url} alt="" className="mb-2 h-12 w-12 object-cover sm:float-left sm:mb-0 sm:mr-4" />}<p className="m-0 text-[16px] text-lxink">{s.name}{!s.active && <span className="ml-2 text-[11px] uppercase tracking-[.14em] text-lxsoft">Hidden</span>}</p>
                    {s.description && <p className="m-0 mt-1 text-[13.5px] text-lxsoft">{s.description}</p>}
                  </div>
                  <span className="rounded-full border border-[#E3DFD9] px-3 py-1 text-[12.5px] text-lxsoft">{mins(s.minutes)}</span>
                  <div className="w-[110px] text-right">
                    <p className="m-0 font-lux text-[24px] leading-none text-lxink">{usd(s.price_cents)}</p>
                    {(s.vip_price_cents != null || L.vipOff > 0) && <p className="m-0 mt-1 text-[11.5px] text-lxsoft">VIP {usd(s.vip_price_cents ?? Math.round(s.price_cents * (100 - L.vipOff) / 100))}</p>}
                    {s.deposit_cents > 0 && <p className="m-0 mt-0.5 text-[11.5px] text-lxsoft">{usd(s.deposit_cents)} deposit</p>}
                  </div>
                  <div className="flex gap-3 text-[12.5px]">
                    <Link href={`?c=${encodeURIComponent(s.category)}&edit=${s.id}`} className="text-lxink underline-offset-4 hover:underline">Edit</Link>
                    <form action={deleteService.bind(null, s.id)}><button className="text-lxsoft hover:text-lxink">Delete</button></form>
                  </div>
                </div>
              ))}
            </section>
          )}

          {view === "plans" && (
            <>
              {(q.edit === "new" || (editing && "includes" in editing)) && (() => {
                const p = q.edit === "new" ? null : (editing as (typeof allPlans)[number])
                return (
                  <form action={savePlan.bind(null, p?.id ?? null)} className={panel + " grid gap-4 py-6 sm:grid-cols-3"}>
                    <h3 className="m-0 font-lux text-[26px] font-normal sm:col-span-3">{p ? p.name : "A new plan"}</h3>
                    <p className={hint + " sm:col-span-3"}>Bundle your services and charge for them on repeat. Clients subscribe from your store.</p>
                    <label className={lab}>Name<input name="name" required defaultValue={p?.name ?? ""} placeholder="Lash club" className={field} /></label>
                    <label className={lab}>Price<input name="price" inputMode="decimal" defaultValue={p ? (p.price_cents / 100).toString() : ""} placeholder="$120" className={field} /></label>
                    <label className={lab}>Charges<select name="every" defaultValue={p?.every ?? "month"} className={field}>{Object.entries(EVERY).map(([k, v]) => <option key={k} value={k}>{v[0].toUpperCase() + v.slice(1)}</option>)}</select></label>
                    <label className={lab + " sm:col-span-3"}>What members get<textarea name="description" rows={2} defaultValue={p?.description ?? ""} placeholder="Two fills a month, priority booking and 10% off products." className={field} /></label>
                    <fieldset className="grid gap-2 sm:col-span-3">
                      <legend className="mb-2 text-[12px] text-lxsoft">Services in the plan, and how many each time it charges</legend>
                      {all.length === 0 && <p className={hint}>Add services first.</p>}
                      {all.map((s) => {
                        const inc = p?.includes.find((i) => i.service_id === s.id)
                        return (
                          <label key={s.id} className="flex items-center gap-3 border-b border-[#EEEBE6] py-2 text-[14px] text-lxink">
                            <input type="checkbox" name="svc" value={s.id} defaultChecked={!!inc} className="h-4 w-4 accent-[#22201D]" />
                            <span className="flex-1">{s.name} <span className="text-lxsoft">· {usd(s.price_cents)}</span></span>
                            <input name={`n_${s.id}`} type="number" min={1} max={31} defaultValue={inc?.count ?? 1} className="w-16 rounded-[10px] border border-[#E3DFD9] px-2 py-1.5 text-[13px]" />
                          </label>
                        )
                      })}
                    </fieldset>
                    <input type="hidden" name="active" value="on" />
                    <div className="flex items-center gap-4 sm:col-span-3"><SaveButton className={btn}>{p ? "Save" : "Add plan"}</SaveButton><Link href="?v=plans" className="text-[13px] text-lxsoft">Cancel</Link></div>
                  </form>
                )
              })()}
              <section className={panel + " py-2"}>
                {allPlans.length === 0 && <div className="py-10 text-center"><p className="m-0 font-lux text-[24px] text-lxink">Turn regulars into members.</p><p className={hint + " mt-2"}>A plan bundles your services into one price that charges on repeat, like a lash club or a monthly facial.</p></div>}
                {allPlans.map((p) => {
                  const worth = p.includes.reduce((n, i) => n + (all.find((s) => s.id === i.service_id)?.price_cents ?? 0) * i.count, 0)
                  return (
                    <div key={p.id} className="flex flex-wrap items-center gap-4 border-b border-[#EEEBE6] py-5 last:border-0">
                      <div className="min-w-0 flex-1">
                        <p className="m-0 text-[16px] text-lxink">{p.name}</p>
                        <p className="m-0 mt-1 text-[13.5px] text-lxsoft">{p.includes.map((i) => `${i.count} × ${all.find((s) => s.id === i.service_id)?.name ?? "service"}`).join(" · ") || p.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="m-0 font-lux text-[24px] leading-none text-lxink">{usd(p.price_cents)}</p>
                        <p className="m-0 mt-1 text-[11.5px] text-lxsoft">{EVERY[p.every] ?? "a month"}{worth > p.price_cents ? ` · saves ${usd(worth - p.price_cents)}` : ""}</p>
                      </div>
                      <div className="flex gap-3 text-[12.5px]">
                        <Link href={`?v=plans&edit=${p.id}`} className="text-lxink underline-offset-4 hover:underline">Edit</Link>
                        <form action={deletePlan.bind(null, p.id)}><button className="text-lxsoft hover:text-lxink">Delete</button></form>
                      </div>
                    </div>
                  )
                })}
              </section>
            </>
          )}

          {view === "supplies" && (
            <>
              {(q.edit === "new" || kit.some((k) => k.id === q.edit)) && (() => {
                const k = kit.find((x) => x.id === q.edit)
                return (
                  <form action={saveSupply.bind(null, k?.id ?? null)} className={panel + " grid gap-4 py-6 sm:grid-cols-4"}>
                    <label className={lab + " sm:col-span-2"}>What it is<input name="name" required defaultValue={k?.name ?? ""} placeholder="Lash glue" className={field} /></label>
                    <label className={lab}>Kind<input name="category" defaultValue={k?.category ?? ""} placeholder="Lash supplies" className={field} /></label>
                    <label className={lab}>How many you have<input name="count" type="number" min={0} defaultValue={k?.count ?? 0} className={field} /></label>
                    <label className={lab}>Tell me when it's down to<input name="low_at" type="number" min={0} defaultValue={k?.low_at ?? 2} className={field} /></label>
                    <label className={lab}>What one costs you<input name="cost" inputMode="decimal" defaultValue={k?.cost_cents != null ? (k.cost_cents / 100).toString() : ""} placeholder="$12" className={field} /></label>
                    <div className="flex items-end gap-4 sm:col-span-2"><SaveButton className={btn}>{k ? "Save" : "Add"}</SaveButton><Link href="?v=supplies" className="text-[13px] text-lxsoft">Cancel</Link></div>
                  </form>
                )
              })()}
              <section className={panel + " py-2"}>
                {kit.length === 0 && <div className="py-10 text-center"><p className="m-0 font-lux text-[24px] text-lxink">What you use on clients.</p><p className={hint + " mt-2"}>Glue, pads, towels, colour. Keep a count and what each one costs. You'll see what's running low before you run out, and what you spend adds up as your expenses. These aren't for sale.</p></div>}
                {kit.map((k) => (
                  <div key={k.id} className="flex flex-wrap items-center gap-4 border-b border-[#EEEBE6] py-4 last:border-0">
                    <div className="min-w-0 flex-1"><p className="m-0 text-[15.5px] text-lxink">{k.name}</p><p className="m-0 text-[12.5px] text-lxsoft">{[k.category, k.cost_cents != null ? `${usd(k.cost_cents)} each` : null].filter(Boolean).join(" · ")}</p></div>
                    <div className="flex items-center gap-2">
                      <form action={bumpSupply.bind(null, k.id, -1)}><button aria-label="One less" className="grid h-8 w-8 place-items-center rounded-full border border-[#CFCAC2] text-lxink">−</button></form>
                      <span className={"w-12 text-center font-lux text-[22px] " + (k.count <= k.low_at ? "text-[#B4553D]" : "text-lxink")}>{k.count}</span>
                      <form action={bumpSupply.bind(null, k.id, 1)}><button aria-label="One more" className="grid h-8 w-8 place-items-center rounded-full border border-[#CFCAC2] text-lxink">+</button></form>
                    </div>
                    <form action={restock.bind(null, k.id)} className="flex items-center gap-2 text-[12.5px]">
                      <input name="qty" type="number" min={1} defaultValue={1} aria-label="How many" className="w-14 rounded-[10px] border border-[#E3DFD9] px-2 py-1.5" />
                      <input name="paid" inputMode="decimal" placeholder={k.cost_cents != null ? usd(k.cost_cents) : "Paid"} aria-label="What you paid in total" className="w-20 rounded-[10px] border border-[#E3DFD9] px-2 py-1.5" />
                      <button className="rounded-full border border-lxink px-3 py-1.5 text-lxink">Restock</button>
                    </form>
                    <div className="flex gap-3 text-[12.5px]"><Link href={`?v=supplies&edit=${k.id}`} className="text-lxink underline-offset-4 hover:underline">Edit</Link><form action={deleteSupply.bind(null, k.id)}><button className="text-lxsoft hover:text-lxink">Delete</button></form></div>
                  </div>
                ))}
              </section>
              <section className={panel + " grid gap-6 py-6 sm:grid-cols-3"}>
                <div><p className="m-0 font-lux text-[30px] leading-none text-lxink">{usd(buys.filter((b) => new Date(b.bought_at).getTime() >= monthAgo).reduce((n, b) => n + b.total_cents, 0))}</p><p className="m-0 mt-1 text-[12px] text-lxsoft">Spent on inventory, last 30 days</p></div>
                <div><p className="m-0 font-lux text-[30px] leading-none text-lxink">{usd(kit.reduce((n, k) => n + (k.cost_cents ?? 0) * k.count, 0))}</p><p className="m-0 mt-1 text-[12px] text-lxsoft">Worth what's on your shelf</p></div>
                <div className="grid content-start gap-1">{buys.slice(0, 4).map((b) => <p key={b.id} className="m-0 flex justify-between text-[12.5px] text-lxink"><span>{b.qty} × {b.name}</span><span>{usd(b.total_cents)}</span></p>)}{buys.length === 0 && <p className={hint}>Restocks show here.</p>}</div>
              </section>
            </>
          )}

          {view === "rules" && (
            <div className={panel + " grid gap-6 py-7"}>
              <form action={saveRules} className="grid gap-5">
                <input type="hidden" name="closed" value={R.closed.join(",")} />
                <div>
                  <h3 className="m-0 font-lux text-[26px] font-normal">When clients can book</h3>
                  <p className={hint + " mt-1"}>Your booking page only shows days with open times. Days you're closed, or fully booked, don't show at all.</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-3">
                  <label className={lab}>They can book up to<div className="flex items-center gap-2"><select name="ahead" defaultValue={String(R.ahead)} className={field}>{[[7, "1 week"], [14, "2 weeks"], [21, "3 weeks"], [28, "4 weeks"], [42, "6 weeks"], [60, "2 months"], [90, "3 months"], [180, "6 months"]].map(([v, l]) => <option key={v} value={v}>{l} ahead</option>)}</select></div></label>
                  <label className={lab}>Notice you need<div className="flex items-center gap-2"><select name="notice" defaultValue={String(R.notice)} className={field}>{[[0, "None"], [1, "1 hour"], [2, "2 hours"], [4, "4 hours"], [12, "12 hours"], [24, "1 day"], [48, "2 days"], [72, "3 days"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div></label>
                  <label className={lab}>Break between clients<div className="flex items-center gap-2"><select name="gap" defaultValue={String(R.gap)} className={field}>{[0, 5, 10, 15, 20, 30, 45, 60].map((v) => <option key={v} value={v}>{v ? `${v} minutes` : "No break"}</option>)}</select></div></label>
                </div>
                <div><SaveButton className={btn}>Save</SaveButton></div>
              </form>
              <form action={savePlace} className="grid gap-4 border-t border-[#ECE8E2] pt-6">
                <div>
                  <h3 className="m-0 font-lux text-[22px] font-normal">Where you usually meet</h3>
                  <p className={hint + " mt-1"}>Your rule for every service. If one service is different, change it on that service. It isn&rsquo;t shown on your page: clients get it in their booking email, once they&rsquo;ve booked.</p>
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-lxink">
                  {([["place", "At my place"], ["zoom", "On a video call"], ["phone", "By phone"], ["client", "At the client\u2019s place"]] as const).map(([k, l]) => (
                    <label key={k} className="flex items-center gap-2"><input type="radio" name="kind" value={k} defaultChecked={P.kind === k || (!P.kind && k === "place")} />{l}</label>))}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className={lab}>Address, if they come to you<input name="address" defaultValue={P.address} placeholder="Street, town, zip" className={field} /></label>
                  <label className={lab}>Video link, if it&rsquo;s online<input name="link" defaultValue={P.link} placeholder="https://zoom.us/j/…" className={field} /></label>
                </div>
                <label className={lab}>Anything else they should know<input name="note" defaultValue={P.note} placeholder="Parking, which door, what to bring" className={field} /></label>
                <div><SaveButton className={btn}>Save</SaveButton></div>
              </form>
              <div className="grid gap-3 border-t border-[#ECE8E2] pt-6">
                <h3 className="m-0 font-lux text-[22px] font-normal">Days you're closed</h3>
                <p className={hint + " m-0"}>Holidays, trips, days off. Nobody can book these.</p>
                <form action={saveRules} className="flex flex-wrap items-end gap-3">
                  <input type="hidden" name="closed" value={R.closed.join(",")} /><input type="hidden" name="ahead" value={R.ahead} /><input type="hidden" name="notice" value={R.notice} /><input type="hidden" name="gap" value={R.gap} />
                  <label className={lab}>Close a day<input name="close_day" type="date" required className={field + " w-auto"} /></label>
                  <SaveButton className={btn}>Close it</SaveButton>
                </form>
                {R.closed.length > 0 && <div className="flex flex-wrap gap-2">{R.closed.map((d) => (
                  <form key={d} action={saveRules}>
                    <input type="hidden" name="closed" value={R.closed.join(",")} /><input type="hidden" name="ahead" value={R.ahead} /><input type="hidden" name="notice" value={R.notice} /><input type="hidden" name="gap" value={R.gap} /><input type="hidden" name="open_day" value={d} />
                    <button className="rounded-full border border-[#E3DFD9] bg-white px-3.5 py-1.5 text-[13px] text-lxink" title="Open this day again">{new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })} ×</button>
                  </form>
                ))}</div>}
              </div>
              <div className="grid gap-3 border-t border-[#ECE8E2] pt-6">
                <div className="flex items-baseline justify-between gap-4"><h3 className="m-0 font-lux text-[22px] font-normal">Opening hours</h3><Link href="/shop/manage/team" className="text-[13px] text-lxink underline">Change hours</Link></div>
                {crew.map((p) => (
                  <div key={p.id} className="grid gap-1">
                    {crew.length > 1 && <p className="m-0 text-[12px] uppercase tracking-[.14em] text-lxsoft">{p.name}</p>}
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-[13.5px] sm:grid-cols-4">{DAYS.map((d, i) => { const h = (p.hours ?? DEFAULT_HOURS)[String(i + 1)]; return <span key={d} className={h ? "text-lxink" : "text-lxsoft"}>{d.slice(0, 3)} · {h ? `${hm(h[0])} – ${hm(h[1])}` : "Closed"}</span> })}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {view === "vip" && (
            <form action={saveLoyalty} className={panel + " grid gap-5 py-7"}>
              <div>
                <h3 className="m-0 font-lux text-[26px] font-normal">Who's a regular, who's VIP</h3>
                <p className={hint + " mt-1"}>Marvberry counts every visit for you. Clients move up on their own as they come back, and you can always set someone by hand on their client page.</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={lab}>A regular after<div className="flex items-center gap-2"><input name="regular" type="number" min={1} defaultValue={L.regular} className={field + " w-24"} /><span className="text-[13.5px] text-lxink">visits</span></div></label>
                <label className={lab}>VIP after<div className="flex items-center gap-2"><input name="vip" type="number" min={1} defaultValue={L.vip} className={field + " w-24"} /><span className="text-[13.5px] text-lxink">visits</span></div></label>
                <label className={lab}>Counting visits in the last<div className="flex items-center gap-2"><input name="days" type="number" min={30} defaultValue={L.days} className={field + " w-24"} /><span className="text-[13.5px] text-lxink">days</span></div></label>
                <label className={lab}>VIPs save, on every service without its own VIP price<div className="flex items-center gap-2"><input name="vip_off" type="number" min={0} max={90} defaultValue={L.vipOff} className={field + " w-24"} /><span className="text-[13.5px] text-lxink">% off</span></div></label>
              </div>
              <p className={hint}>VIP prices show to VIP clients when they book with their email, and on your schedule when you book them in.</p>
              <div><SaveButton className={btn}>Save</SaveButton></div>
            </form>
          )}
        </div>

        <aside className="grid content-start gap-6">
          <div className="rounded-[22px] bg-lxink px-7 py-6 text-white">
            <p className="m-0 text-[12px] uppercase tracking-[.18em] text-white/60">Your menu</p>
            <div className="mt-4 flex gap-8">
              <div><p className="m-0 font-lux text-[44px] leading-none">{all.filter((s) => s.active).length}</p><p className="m-0 mt-1 text-[11px] uppercase tracking-[.14em] text-white/60">Services</p></div>
              <div><p className="m-0 font-lux text-[44px] leading-none">{allPlans.filter((p) => p.active).length}</p><p className="m-0 mt-1 text-[11px] uppercase tracking-[.14em] text-white/60">Plans</p></div>
            </div>
          </div>
          <div className={panel + " py-6"}>
            <div className="flex items-center justify-between"><p className="m-0 font-lux text-[22px] text-lxink">Running low</p>{low.length > 0 && <span className="rounded-full bg-[#F8D2BE] px-2.5 py-0.5 text-[11.5px] text-lxink">{low.length}</span>}</div>
            {low.length === 0 && <p className={hint + " mt-3"}>Nothing's running low. Supplies you keep count of show up here when they get close to out.</p>}
            {low.slice(0, 6).map((p) => (
              <div key={p.id} className="mt-4 flex items-center justify-between gap-3 border-t border-[#EEEBE6] pt-4">
                <div className="min-w-0"><p className="m-0 truncate text-[14px] text-lxink">{p.title}</p>{p.category && <p className="m-0 text-[12px] text-lxsoft">{p.category}</p>}</div>
                <span className="shrink-0 text-[12.5px] text-[#B4553D]">{p.stock} left</span>
              </div>
            ))}
            <Link href="?v=supplies" className="mt-5 inline-block text-[12.5px] text-lxsoft underline-offset-4 hover:text-lxink hover:underline">Your inventory</Link>
          </div>
        </aside>
      </div>
    </Frame>
  )
}
