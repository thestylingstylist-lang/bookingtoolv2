import Link from "next/link"
import { notFound } from "next/navigation"
import { formatInTimeZone } from "date-fns-tz"
import { payMethods, STRIPE_METHODS_URL } from "@/lib/pay-methods"
import { storeById, storeProducts, storeSessions, signToken, usd, perWords, PARTS, storeParts } from "@/lib/store"
import { saveStore, saveProduct, deleteProduct, saveSession, deleteSession, savePage, saveParts } from "../actions"
import { DORRAINE_FIELDS, DORRAINE_DEFAULTS, pageText } from "@/lib/page-content"
import FileField from "./file-field"
import SaveButton from "@/app/save-button"

const input = "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
const label = "grid gap-1 text-xs font-medium text-neutral-600"
const card = "rounded-2xl bg-white/85 p-6 shadow-sm"

// One editor for a store, used by the Marvberry team and by the shop owner.
export default async function StoreEditor({ id, owner = false, part = "all" }: { id: string; owner?: boolean; part?: "all" | "settings" | "page" | "products" | "sessions" }) {
  const show = (k: string) => part === "all" || part === k
  const store = await storeById(id)
  const methods = part === "all" || part === "settings" ? await payMethods(store?.stripe_account_id ?? null) : null
  if (!store) notFound()
  const [products, sessions] = await Promise.all([storeProducts(id, true), storeSessions(id)])
  const page = pageText(store.page)
  const connect = `https://www.marvberry.com/api/stripe/connect/start?t=${encodeURIComponent(signToken({ st: id, x: Date.now() + 14 * 86400000 }))}`

  return (
    <main className={owner ? "relative w-full space-y-8" : "relative mx-auto max-w-5xl space-y-8 px-6 py-10"}>
      {!owner && <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold tracking-tight">{store.name}</h1>
        <div className="flex gap-5">
          {store.owner_email ? <a href={`/admin/stores/${store.id}/enter`} className="text-sm underline" target="_blank">Open {store.name} back office</a> : <span className="text-sm text-neutral-500">Add the owner&rsquo;s sign-in email below to open the back office</span>}
          <a href={`/admin/stores/${store.id}/gift`} className="text-sm underline">Give as a gift</a>
          <Link href={`/store/${store.slug}`} className="text-sm underline" target="_blank">Open the store</Link>
        </div>
      </div>}

{!owner && (
      <section className={card}>
        <h2 className="text-lg font-semibold">Type of account</h2>
        <p className="mt-1 text-sm text-neutral-500">What this store uses. Its back office only shows these.</p>
        <form action={saveParts.bind(null, id)} className="mt-4 flex flex-wrap items-center gap-6">
          {PARTS.map(([k, l]) => (
            <label key={k} className="flex items-center gap-2 text-sm"><input type="checkbox" name={k} defaultChecked={storeParts(store.page).includes(k)} className="h-4 w-4 accent-neutral-900" />{l}</label>
          ))}
          <label className="flex items-center gap-2 text-sm">Team seats<input type="number" name="team_seats" min={1} max={50} defaultValue={store.page?.team_seats ?? "1"} className="w-16 rounded-md border border-neutral-300 px-2 py-1" /></label>
          <SaveButton className="rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white">Save</SaveButton>
        </form>
        <form action={`/admin/stores/${id}/paylink`} method="get" className="mt-6 flex flex-wrap items-center gap-3 border-t border-neutral-200 pt-5">
          <span className="text-sm font-medium">Payment link for the store's plan</span>
          <input name="e" type="email" required placeholder="Owner's email" className={input} style={{ maxWidth: 280 }} />
          <button className="rounded-lg border border-neutral-900 px-4 py-2 text-sm">Make the link</button>
        </form>
      </section>
)}

{show("settings") && (
      <section className={card}>
        <h2 className="text-lg font-semibold">Payments</h2>
        {store.stripe_account_id ? (
          <>
          <p className="mt-2 text-sm"><span className="mr-2 inline-block rounded-full bg-[#DDF5B5] px-3 py-1 text-xs">Connected</span>Stripe is connected. Payments go straight to {owner ? "your bank" : "the owner's bank"}.</p>
          {methods && <div className="mt-6 border-t border-[#E3DFD9] pt-5">
            <p className="m-0 text-[11px] uppercase tracking-[.2em] text-neutral-500">How {owner ? "your" : "the store's"} customers can pay</p>
            <ul className="m-0 mt-3 grid list-none gap-0 p-0">{methods.map((m) => (
              <li key={m.key} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE7] py-3 last:border-0">
                <span><span className="block text-[15px] text-lxink">{m.label}</span><span className="block text-[12.5px] text-neutral-500">{m.note}</span></span>
                {m.on === true ? <span className="rounded-full bg-[#DDF5B5] px-3 py-1 text-xs">On</span>
                  : <a href={STRIPE_METHODS_URL} target="_blank" rel="noopener" className="rounded-full bg-lxink px-4 py-2 text-[13px] text-white no-underline">{m.on === false ? "Turn on" : "Check in Stripe"}</a>}
              </li>))}</ul>
            {owner && <p className="mb-0 mt-3 text-[12.5px] text-neutral-500">&ldquo;Turn on&rdquo; opens the page in your Stripe with that switch. Flip it, come back, and it shows on your checkout straight away.</p>}
          </div>}
          </>
        ) : (
          owner ? (
            <div className="mt-3 grid gap-8 text-sm md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div>
                <p className="m-0 text-[15px]">Connect your payments so the money from every sale goes straight to your bank. Marvberry never holds or touches it.</p>
                <p className="mb-2 mt-5 text-[11px] uppercase tracking-[.18em] text-neutral-500">Have these ready</p>
                <ul className="m-0 list-none space-y-1.5 p-0">
                  <li>Your bank account and routing number</li>
                  <li>A photo ID, like your driver&rsquo;s license</li>
                  <li>Your phone, for a text code</li>
                  <li>Your Social Security number or your business EIN</li>
                </ul>
                <a href={connect} className="mt-6 inline-block bg-neutral-900 px-7 py-3 text-white no-underline">Connect Stripe</a>
                <p className="mt-3 text-xs text-neutral-500">It takes about 10 minutes. You can stop and come back, and your progress is saved.</p>
              </div>
              <ol className="m-0 list-none space-y-4 p-0">
                {[
                  ["Tap Connect Stripe", "Stripe is the secure company that handles card payments for your store."],
                  ["Sign in, or create your Stripe account", "Use the email you want your payment notices to go to."],
                  ["Tell Stripe about you", "Your name, address and what you sell. For a ministry, choose \u201cIndividual\u201d if you don\u2019t have a registered business."],
                  ["Add your bank", "This is where your money lands, usually two business days after each sale."],
                  ["Come back here", "Stripe brings you back on its own, and this box turns into \u201cStripe is connected.\u201d"],
                ].map(([t, d], i) => (
                  <li key={t} className="flex gap-4"><span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-neutral-900 text-xs text-white">{i + 1}</span><span><b className="block font-medium">{t}</b><span className="text-neutral-600">{d}</span></span></li>
                ))}
              </ol>
            </div>
          ) : (
            <div className="mt-2 space-y-2 text-sm">
              <p>Not connected yet. Send the owner this link to sign in to their own Stripe account and approve. It works for 14 days.</p>
              <p className="break-all rounded-lg bg-neutral-100 p-3 font-mono text-xs">{connect}</p>
            </div>
          )
        )}
      </section>
      )}

{show("settings") && (
      <section className={card}>
        <h2 className="text-lg font-semibold">Store details</h2>
        <form action={saveStore.bind(null, id)} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className={label}>Name<input name="name" defaultValue={store.name} className={input} /></label>
          <label className={label}>Store email (order notices; customer replies go here)<input name="contact_email" defaultValue={store.contact_email ?? ""} className={input} /></label>
          <label className={`${label} sm:col-span-2`}>Welcome text<textarea name="intro" defaultValue={store.intro ?? ""} rows={6} className={input} /></label>
          <label className={`${label} sm:col-span-2`}>Membership text<textarea name="membership_intro" defaultValue={store.membership_intro ?? ""} rows={3} className={input} /></label>
          {!owner && <label className={label}>Your Zoom link for going live<input name="live_url" defaultValue={store.live_url ?? ""} placeholder="https://zoom.us/j/…" className={input} /></label>}
          <label className={label}>Booking page link<input name="booking_url" defaultValue={store.booking_url ?? ""} placeholder="https://www.marvberry.com/book/…" className={input} /></label>
          <label className={label}>Checkout
            <select name="checkout" defaultValue={store.page?.checkout ?? "slide"} className={input}>
              <option value="slide">Slides over the store, right from the cart</option>
              <option value="page">Its own full page</option>
            </select>
          </label>
          <label className={label}>Region
            <select name="region" defaultValue={store.page?.region ?? "US"} className={input}>
              <option value="US">United States (USD $)</option>
              <option value="CA">Canada</option>
              <option value="GB">United Kingdom</option>
              <option value="JM">Jamaica</option>
              <option value="BS">The Bahamas</option>
              <option value="OTHER">Somewhere else</option>
            </select>
          </label>
          {/* Owners change their sign-in email in Settings, with the password; the team changes it here. */}
          {!owner && <label className={label}>Owner\u2019s sign-in email<input name="owner_email" type="email" defaultValue={store.owner_email ?? ""} className={input} /></label>}
          {owner ? (
            <>
              <label className={label}>Your logo<span className="flex items-center gap-3">{store.logo_url && <img src={store.logo_url} alt="" className="h-10 w-10 rounded object-contain" />}<input type="file" name="logo_file" accept="image/*" /></span><input type="hidden" name="logo_url" value={store.logo_url ?? ""} /></label>
              <label className={label}>Wide photo across the top of your store<span className="flex items-center gap-3">{store.banner_url && <img src={store.banner_url} alt="" className="h-10 w-16 rounded object-cover" />}<input type="file" name="banner_file" accept="image/*" /></span><input type="hidden" name="banner_url" value={store.banner_url ?? ""} /></label>
            </>
          ) : (
            <>
              <label className={label}>Logo link<input name="logo_url" defaultValue={store.logo_url ?? ""} className={input} /><input type="file" name="logo_file" accept="image/*" /></label>
              <label className={label}>Banner link<input name="banner_url" defaultValue={store.banner_url ?? ""} className={input} /><input type="file" name="banner_file" accept="image/*" /></label>
            </>
          )}
          {!owner && <label className={label}>Who can post in the community
            <select name="who_can_post" defaultValue={store.who_can_post ?? "owner"} className={input}>
              <option value="owner">Only me</option>
              <option value="roles">Me and members with a role</option>
              <option value="everyone">Everyone in the community</option>
            </select>
          </label>}
          <fieldset className="grid gap-4 border-t border-neutral-200 pt-5 sm:col-span-2 sm:grid-cols-2">
            <legend className="text-sm font-medium">Shipping <span className="font-normal text-neutral-500">· for things you mail. Customers see real USPS, UPS and FedEx prices for their address.</span></legend>
            <input type="hidden" name="ship_field" value="1" />
            <label className={label}>Ships from (name on the label)<input name="ship_name" defaultValue={store.page?.ship_name ?? store.name} className={input} /></label>
            <label className={label}>Street<input name="ship_street" defaultValue={store.page?.ship_street ?? ""} autoComplete="address-line1" className={input} /></label>
            <label className={label}>Apartment, suite (optional)<input name="ship_street2" defaultValue={store.page?.ship_street2 ?? ""} className={input} /></label>
            <label className={label}>City<input name="ship_city" defaultValue={store.page?.ship_city ?? ""} className={input} /></label>
            <label className={label}>State<input name="ship_state" defaultValue={store.page?.ship_state ?? ""} placeholder="NJ" className={input} /></label>
            <label className={label}>ZIP<input name="ship_zip" defaultValue={store.page?.ship_zip ?? ""} inputMode="numeric" className={input} /></label>
            <label className={label}>Weight of one item, in ounces<input name="ship_oz" defaultValue={store.page?.ship_oz ?? ""} inputMode="decimal" placeholder="16 (a paperback is about 10 to 16)" className={input} /></label>
            <label className={label}>Your box, in inches (length × width × height)<span className="flex gap-2"><input name="ship_l" defaultValue={store.page?.ship_l ?? ""} placeholder="10" inputMode="decimal" className={input} /><input name="ship_w" defaultValue={store.page?.ship_w ?? ""} placeholder="8" inputMode="decimal" className={input} /><input name="ship_h" defaultValue={store.page?.ship_h ?? ""} placeholder="2" inputMode="decimal" className={input} /></span></label>
            <label className={label}>Who you ship with
              <select name="ship_carrier" defaultValue={store.page?.ship_carrier ?? ""} className={input}>
                <option value="">Let customers choose (USPS, UPS and FedEx)</option>
                <option value="usps">USPS</option>
                <option value="ups">UPS</option>
                <option value="fedex">FedEx</option>
              </select>
              <small className="font-normal text-neutral-500">Pick the one closest to you. Customers then see only that carrier&rsquo;s prices.</small>
            </label>
            <label className={label}>Handling fee, in dollars (optional)<input name="ship_handling" defaultValue={store.page?.ship_handling ?? ""} inputMode="decimal" placeholder="1.50" className={input} /><small className="font-normal text-neutral-500">Added to each shipping price to cover boxes, tape and your time.</small></label>
            <label className={label}>Backup flat rate, in dollars<input name="ship_flat" defaultValue={store.page?.ship_flat ?? ""} inputMode="decimal" placeholder="5.99" className={input} /><small className="font-normal text-neutral-500">Used only if live prices can&rsquo;t be found for an address.</small></label>
          </fieldset>
          <label className="flex items-start gap-2 self-end text-sm sm:col-span-2"><input type="hidden" name="tax_field" value="1" /><input type="checkbox" name="collect_tax" defaultChecked={!!store.collect_tax} className="mt-1" /><span>Add sales tax at checkout<small className="block text-neutral-500">Stripe works out the right tax from each buyer&rsquo;s address. Turn on tax in your own Stripe first (Settings › Tax), and check with your accountant where you need to collect it.</small></span></label>
          {!owner && <label className="flex items-center gap-2 self-end text-sm"><input type="hidden" name="gift_field" value="1" /><input type="checkbox" name="allow_gift" defaultChecked={!!store.allow_gift} />Let members add a little extra every month, on top of their membership</label>}
          <SaveButton className="w-fit rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white sm:col-span-2">Save details</SaveButton>
        </form>
      </section>
      )}

      {show("page") && store.slug === "dorraine-ministry" && (
        <section className={card}>
          <h2 className="text-lg font-semibold">Your page</h2>
          <p className="mt-1 text-sm text-neutral-600">Change the words and photos on your store. Leave a box empty to go back to the original.</p>
          <form action={savePage.bind(null, id)} className="mt-4 grid gap-6">
            {[...new Set(DORRAINE_FIELDS.map((f) => f.section))].map((sec) => (
              <fieldset key={sec} className="grid gap-3 border-t border-neutral-200 pt-4 sm:grid-cols-2">
                <legend className="pr-2 text-sm font-semibold">{sec}</legend>
                {DORRAINE_FIELDS.filter((f) => f.section === sec).map((f) =>
                  f.kind === "photo" ? (
                    <div key={f.key} className={`${label} sm:col-span-2`}>
                      {f.label}
                      <div className="flex flex-wrap items-center gap-4">
                        <img src={page[f.key]} alt="" className="h-24 w-36 rounded object-cover" />
                        <input type="file" name={f.key} accept="image/*" />
                        {store.page?.[f.key] && <label className="flex items-center gap-2 font-normal"><input type="checkbox" name={`${f.key}_reset`} />Use the original photo</label>}
                      </div>
                    </div>
                  ) : (
                    <label key={f.key} className={`${label} ${f.kind === "long" ? "sm:col-span-2" : ""}`}>{f.label}
                      {f.kind === "long" ? <textarea name={f.key} defaultValue={store.page?.[f.key] ?? ""} placeholder={DORRAINE_DEFAULTS[f.key]} rows={3} className={input} /> : <input name={f.key} defaultValue={store.page?.[f.key] ?? ""} placeholder={DORRAINE_DEFAULTS[f.key]} className={input} />}
                    </label>
                  ),
                )}
              </fieldset>
            ))}
            <div className="flex items-center gap-4">
              <SaveButton className="w-fit rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white">Save my page</SaveButton>
              <a href={`/store/${store.slug}`} target="_blank" className="text-sm underline">See my store</a>
            </div>
          </form>
        </section>
      )}

{show("products") && (
      <section className={card}>
        <h2 className="text-lg font-semibold">Products</h2>
        <p className="mt-1 text-sm text-neutral-500">Digital: bought in the cart, downloaded right away. Membership: monthly, in the same cart. Amazon: a &ldquo;Buy on Amazon&rdquo; button.</p>
        <div className="mt-4 space-y-4">
          {[...products, null].map((p) => (
            <details key={p?.id ?? "new"} className="rounded-xl border border-neutral-200 p-4" open={!p}>
              <summary className="cursor-pointer text-sm font-medium">
                {p ? `${p.title} · ${p.access === "free" ? "Free" : p.access === "donation" ? "By donation" : usd(p.price_cents)}${perWords(p)} · ${p.kind === "external" ? "Amazon" : p.kind}${p.active ? "" : " · hidden"}` : "Add a product"}
              </summary>
              <form action={saveProduct.bind(null, id, p?.id ?? null)} className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className={label}>Type
                  <select name="kind" defaultValue={p?.kind ?? "digital"} className={input}>
                    <option value="digital">Digital product</option>
                    <option value="membership">Monthly membership</option>
                    <option value="external">Sold on Amazon</option>
                  </select>
                </label>
                <label className={label}>Who can open it
                  <select name="access" defaultValue={p?.access ?? "paid"} className={input}>
                    <option value="paid">Paid</option>
                    <option value="donation">By donation (they choose the amount)</option>
                    <option value="free">Free</option>
                  </select>
                </label>
                <label className={label}>Price (USD, for Paid)<input name="price" defaultValue={p ? (p.price_cents / 100).toFixed(2) : ""} className={input} /></label>
                <label className={`${label} sm:col-span-2`}>Title<input name="title" defaultValue={p?.title ?? ""} className={input} required /></label>
                <label className={`${label} sm:col-span-2`}>Description<textarea name="description" defaultValue={p?.description ?? ""} rows={4} className={input} /></label>
                <label className={label}>Picture link<input name="image_url" defaultValue={p?.image_url ?? ""} className={input} /><input type="file" name="image_file" accept="image/*" /></label>
                <label className={label}>Amazon link (Amazon products)<input name="external_url" defaultValue={p?.external_url ?? ""} className={input} /></label>
                <div className={label}>File (digital products)<FileField storeId={id} current={p?.file_path ?? null} /></div>
                <div className="flex items-end gap-4">
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={p ? p.active : true} /> Show in the store</label>
                  <label className={label}>Order<input name="position" defaultValue={p?.position ?? 0} className={`${input} w-20`} /></label>
                </div>
                <div className="flex gap-3 sm:col-span-2">
                  <SaveButton className="rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white">{p ? "Save" : "Add product"}</SaveButton>
                  {p && <button formAction={deleteProduct.bind(null, id, p.id)} className="rounded-lg border px-4 py-2 text-sm">Delete</button>}
                </div>
              </form>
            </details>
          ))}
        </div>
      </section>
      )}

{show("sessions") && (
      <section className={card}>
        <h2 className="text-lg font-semibold">Live sessions (members only)</h2>
        <div className="mt-4 space-y-4">
          {[...sessions, null].map((s) => (
            <details key={s?.id ?? "new"} className="rounded-xl border border-neutral-200 p-4" open={!s}>
              <summary className="cursor-pointer text-sm font-medium">
                {s ? `${s.title}${s.starts_at ? ` · ${formatInTimeZone(new Date(s.starts_at), "America/New_York", "MMM d, h:mm a")} ET` : ""}` : "Add a session"}
              </summary>
              <form action={saveSession.bind(null, id, s?.id ?? null)} className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className={`${label} sm:col-span-2`}>Title<input name="title" defaultValue={s?.title ?? ""} className={input} required /></label>
                <label className={label}>Date<input type="date" name="date" defaultValue={s?.starts_at ? formatInTimeZone(new Date(s.starts_at), "America/New_York", "yyyy-MM-dd") : ""} className={input} /></label>
                <label className={label}>Time (Eastern)<input type="time" name="time" defaultValue={s?.starts_at ? formatInTimeZone(new Date(s.starts_at), "America/New_York", "HH:mm") : "19:00"} className={input} /></label>
                <label className={label}>Zoom link<input name="zoom_url" defaultValue={s?.zoom_url ?? ""} className={input} /></label>
                <label className={label}>Recording link (after)<input name="recording_url" defaultValue={s?.recording_url ?? ""} className={input} /></label>
                <label className={`${label} sm:col-span-2`}>Details<input name="details" defaultValue={s?.details ?? ""} className={input} /></label>
                <div className="flex gap-3 sm:col-span-2">
                  <SaveButton className="rounded-lg bg-neutral-900 px-4 py-2 text-sm text-white">{s ? "Save" : "Add session"}</SaveButton>
                  {s && <button formAction={deleteSession.bind(null, id, s.id)} className="rounded-lg border px-4 py-2 text-sm">Delete</button>}
                </div>
              </form>
            </details>
          ))}
        </div>
      </section>
      )}
    </main>
  )
}
