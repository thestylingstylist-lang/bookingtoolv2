// Products as a calm list: photo, name, who can open it, price, status. Tap one to change it.
import Link from "next/link"
import { storeProducts, usd, lowAt, stockOf, type StoreProduct, BILLING, perWords } from "@/lib/store"
import { saveProduct, deleteProduct, saveStock, toggleProduct } from "@/app/admin/stores/actions"
import FileField from "@/app/admin/stores/[id]/file-field"
import { ownerStore } from "../owner"
import Frame, { flat, hint } from "../frame"
import { shopTabs } from "../tabs"
import SaveButton from "@/app/save-button"

const field = "w-full rounded-[12px] border border-[#E3DFD9] bg-white px-3.5 py-2.5 text-[14px] text-lxink"
const lab = "grid gap-1.5 text-[12px] text-lxsoft"
const KIND: Record<string, string> = { digital: "Download", physical: "Physical", membership: "Membership", external: "On Amazon" }
const price = (p: StoreProduct) => (p.access === "free" ? "Free" : p.access === "donation" ? "By donation" : p.sale_cents && p.kind !== "membership" ? `${usd(p.sale_cents)} (was ${usd(p.price_cents)})` : `${usd(p.price_cents)}${perWords(p)}`)
const thumb = (p: StoreProduct, s = "h-12 w-12") => p.image_url ? <img src={p.image_url} alt="" className={`${s} shrink-0 rounded-[12px] object-cover`} /> : <span className={`${s} shrink-0 rounded-[12px] bg-[#EFEDEA]`} />

export default async function Products({ searchParams }: { searchParams: Promise<{ v?: string; edit?: string; e?: string }> }) {
  const store = await ownerStore()
  const sp = await searchParams
  const v = sp.v === "inventory" || sp.v === "collections" ? sp.v : "all"
  const products = await storeProducts(store.id, true)
  const editing = sp.edit === "new" ? null : products.find((p) => p.id === sp.edit)
  const pills = [
    { href: "?v=all", label: "All products", on: v === "all" },
    { href: "?v=inventory", label: "Inventory", on: v === "inventory" },
    { href: "?v=collections", label: "Collections", on: v === "collections" },
  ]
  const groups = new Map<string, StoreProduct[]>()
  for (const p of products) if (p.collection) groups.set(p.collection, [...(groups.get(p.collection) ?? []), p])

  return (
    <Frame kicker="Shop" title="Products" tabs={shopTabs("Products")} pills={pills} action={<span className="flex flex-wrap gap-2"><Link href="/shop/manage/products/import" className="inline-flex rounded-full bg-[#F1EFEC] px-5 py-2.5 text-[13.5px] text-lxink no-underline">Bring products over</Link><Link href="?edit=new" className="inline-flex rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline">+ Add a product</Link></span>}>
      {sp.e === "billing" && <div className="rounded-[16px] bg-[#F8D2BE] px-5 py-3 text-[14px]">Everything saved except &ldquo;How often it charges.&rdquo; The database needs one quick refresh before that setting can save.</div>}
      {sp.edit && (editing || sp.edit === "new") && <Editor storeId={store.id} p={editing ?? null} collections={[...groups.keys()]} />}

      {v === "all" && (
        <div className={flat}>
          {products.length === 0 && <p className={hint + " py-5"}>Nothing here yet. Add your first product and it shows up in your store.</p>}
          {products.map((p) => (
            <div key={p.id} className="flex items-center gap-3 border-t border-[#EEEBE7] first:border-0">
              <Link href={`?edit=${p.id}`} className="grid flex-1 grid-cols-[auto_1fr_auto] items-center gap-4 py-3.5 text-lxink no-underline md:grid-cols-[auto_2fr_1fr_1fr_150px_110px]">
                {thumb(p)}
                <span className="min-w-0"><b className={"block truncate text-[14.5px] font-medium " + (p.active ? "" : "text-lxsoft")}>{p.title}</b><small className="text-[12.5px] text-lxsoft md:hidden">{KIND[p.kind === "digital" && (p.stock != null || (p.variants?.length ?? 0) > 0) ? "physical" : p.kind]} · {price(p)}</small></span>
                <span className="hidden text-[13.5px] text-lxsoft md:block">{KIND[p.kind === "digital" && (p.stock != null || (p.variants?.length ?? 0) > 0) ? "physical" : p.kind]}</span>
                <span className="hidden text-[13.5px] text-lxsoft md:block">{p.collection ?? "—"}</span>
                <span className="hidden text-[14px] md:block">{p.sale_cents && p.kind !== "membership" && p.access !== "free" && p.access !== "donation" ? <><s className="mr-1.5 text-lxsoft">{usd(p.price_cents)}</s>{usd(p.sale_cents)}</> : price(p)}</span>
                <span className="flex items-center gap-2 text-[13px]"><i className={"h-2 w-2 rounded-full " + (p.active ? "bg-lxink" : "bg-[#CFCAC2]")} />{p.active ? "In your store" : "Hidden"}</span>
              </Link>
              <form action={toggleProduct.bind(null, store.id, p.id, !p.active)}>
                <button aria-label={p.active ? `Hide ${p.title} from your store` : `Show ${p.title} in your store`} title={p.active ? "Hide from your store" : "Show in your store"} className={"grid h-9 w-9 place-items-center rounded-full hover:bg-[#F4F2EF] " + (p.active ? "text-lxink" : "text-[#b5b0a8]")}>
                  {p.active ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></svg>
                    : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.4-1M9.9 9.9a3 3 0 0 0 4.2 4.2" /></svg>}
                </button>
              </form>
            </div>
          ))}
        </div>
      )}

      {v === "inventory" && (
        // Laid out like a designer's spec book: cream paper, hairlines, small capitals, square swatches.
        <form action={saveStock.bind(null, store.id)} className="border-t border-[#E3DFD9] pt-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-lxink/15 pb-5">
            <div><p className="m-0 font-lux text-[30px] uppercase tracking-[.18em]">{store.name.split(/\s+/)[0]}</p><p className="m-0 mt-1 text-[10.5px] uppercase tracking-[.28em] text-[#8a857d]">Inventory</p></div>
            <p className="m-0 max-w-[420px] text-[12.5px] leading-relaxed text-lxsoft">How many are left of each thing you mail yourself. Downloads and memberships never run out, so leave those blank (∞).</p>
          </div>
          <div className="hidden grid-cols-[64px_2fr_90px_120px_100px_1fr_1fr_1fr_1fr] gap-5 border-b border-lxink/10 py-3 text-[9.5px] uppercase tracking-[.22em] text-[#8a857d] lg:grid">
            <span>Photo</span><span>Product</span><span>SKU</span><span>Status</span><span>Inventory</span><span>Category</span><span>Product type</span><span>Channel</span><span>Vendor</span>
          </div>
          {products.length === 0 && <p className={hint + " py-6"}>Nothing to count yet.</p>}
          {products.map((p) => (
            <div key={p.id} className="grid grid-cols-[56px_1fr_80px] items-center gap-4 border-b border-lxink/10 py-4 lg:grid-cols-[64px_2fr_90px_120px_100px_1fr_1fr_1fr_1fr] lg:gap-5">
              {p.image_url ? <img src={p.image_url} alt="" className="aspect-square w-full object-cover" /> : <span className="aspect-square w-full bg-[#E9E4DA]" />}
              <span className="min-w-0"><b className="block truncate text-[13.5px] font-medium">{p.title}</b><small className="text-[11.5px] text-lxsoft">{price(p)}{p.cost_cents != null && p.access !== "free" ? ` · costs you ${usd(p.cost_cents)} · you keep ${usd(Math.max(0, p.price_cents - p.cost_cents))}` : ""}</small>{p.variants?.length ? <small className="block text-[11px] text-lxsoft">{p.variants.map((v) => `${v.name} ${v.stock ?? "∞"}`).join(" · ")}</small> : null}{p.location || p.barcode ? <small className="block text-[11px] text-[#a29d95]">{[p.location, p.barcode].filter(Boolean).join(" · ")}</small> : null}</span>
              <span className="hidden font-mono text-[11.5px] tracking-wider text-lxsoft lg:block">{p.sku ?? "—"}</span>
              <span className={"hidden text-[10.5px] uppercase tracking-[.18em] lg:block " + (!p.active ? "text-[#a29d95]" : stockOf(p) === 0 ? "text-[#B3423A]" : stockOf(p) != null && stockOf(p)! <= lowAt(p) ? "text-[#8C7040]" : "text-lxink")}>{!p.active ? "Hidden" : stockOf(p) === 0 ? "Sold out" : stockOf(p) != null && stockOf(p)! <= lowAt(p) ? "Running low" : "Active"}</span>
              {p.variants?.length ? (
                <span className="flex flex-col gap-1">{p.variants.map((v, i) => <label key={i} className="flex items-center gap-2 text-[11px] text-lxsoft"><span className="w-12 truncate">{v.name}</span><input name={`vstock_${p.id}_${i}`} defaultValue={v.stock ?? ""} inputMode="numeric" placeholder="∞" className="w-full border-0 border-b border-lxink/20 bg-transparent px-0 py-0.5 text-[12.5px] text-lxink outline-none focus:border-lxink" /></label>)}</span>
              ) : <input name={`stock_${p.id}`} defaultValue={p.stock ?? ""} inputMode="numeric" placeholder="∞" aria-label={`How many ${p.title} left`} className="w-full border-0 border-b border-lxink/20 bg-transparent px-0 py-1 text-[13.5px] outline-none focus:border-lxink" />}
              <span className="hidden text-[12.5px] text-lxsoft lg:block">{p.category ?? "—"}</span>
              <span className="hidden text-[12.5px] text-lxsoft lg:block">{KIND[p.kind === "digital" && (p.stock != null || (p.variants?.length ?? 0) > 0) ? "physical" : p.kind]}</span>
              <span className="hidden text-[12.5px] text-lxsoft lg:block">{p.kind === "external" ? "Amazon" : "Your store"}</span>
              <span className="hidden truncate text-[12.5px] text-lxsoft lg:block">{p.vendor ?? store.name}</span>
            </div>
          ))}
          {products.length > 0 && <div className="flex items-center justify-between pt-5"><span className="text-[10px] uppercase tracking-[.24em] text-[#8a857d]">{products.length} {products.length === 1 ? "item" : "items"}</span><SaveButton className="rounded-full bg-lxink px-5 py-2.5 text-[13px] text-white">Save inventory</SaveButton></div>}
        </form>
      )}

      {v === "collections" && (
        <>
          <p className={hint}>A collection groups products that belong together, like &ldquo;Devotionals&rdquo; or &ldquo;For couples&rdquo;. Open a product and choose its collection.</p>
          {groups.size === 0 && <div className="py-2"><p className={hint}>No collections yet.</p></div>}
          <div className="grid gap-x-10 md:grid-cols-2 xl:grid-cols-3">
            {[...groups].map(([name, list]) => (
              <div key={name} className="border-t border-[#E3DFD9] py-5">
                <div className="flex items-baseline justify-between"><h3 className="m-0 font-lux text-[22px] font-normal">{name}</h3><span className="text-[12.5px] text-lxsoft">{list.length} {list.length === 1 ? "product" : "products"}</span></div>
                <div className="mt-3 flex flex-col gap-2.5">{list.map((p) => <Link key={p.id} href={`?edit=${p.id}&v=collections`} className="flex items-center gap-3 text-[14px] text-lxink no-underline">{thumb(p, "h-9 w-9")}{p.title}</Link>)}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </Frame>
  )
}

function Editor({ storeId, p, collections }: { storeId: string; p: StoreProduct | null; collections: string[] }) {
  return (
    <form action={saveProduct.bind(null, storeId, p?.id ?? null)} className={flat + " grid gap-4 py-6 md:grid-cols-[180px_1fr] md:gap-8"}>
      <div className="flex flex-col gap-2">
        {p?.image_url ? <img src={p.image_url} alt="" className="aspect-[4/5] w-full rounded-[16px] object-cover" /> : <span className="aspect-[4/5] w-full rounded-[16px] bg-[#EFEDEA]" />}
        <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-full border border-[#D9D4CC] bg-white px-4 py-2 text-[13px] text-lxink hover:border-lxink">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 16V4M7 9l5-5 5 5M5 20h14" /></svg>
          {p?.image_url ? "Change photo" : "Add a photo"}
          <input type="file" name="image_file" accept="image/*" className="sr-only" />
        </label>
        <input type="hidden" name="image_url" defaultValue={p?.image_url ?? ""} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <h3 className="m-0 font-lux text-[24px] font-normal sm:col-span-2">{p ? p.title : "A new product"}</h3>
        <p className="m-0 mt-4 border-t border-[#E3DFD9] pt-5 text-[11px] uppercase tracking-[.18em] text-lxsoft sm:col-span-2">About it</p>
        <label className={lab + " sm:col-span-2"}>Name<input name="title" required defaultValue={p?.title ?? ""} className={field} /></label>
        <label className={lab + " sm:col-span-2"}>What it is
          <select name="kind" defaultValue={p?.kind === "digital" && (p.stock != null || (p.variants?.length ?? 0) > 0) ? "physical" : p?.kind ?? "digital"} className={field}><option value="digital">A download</option><option value="physical">A physical product (you ship it)</option><option value="membership">A membership</option><option value="external">Sold on Amazon</option></select>
        </label>
        <label className={lab + " sm:col-span-2"}>Description and features<textarea name="description" rows={5} defaultValue={p?.description ?? ""} className={field} placeholder={"Tell people about it.\n- Start a line with a dash\n- and it shows under \u201cWhat\u2019s included\u201d"} /><span className="text-[12px] text-lxsoft">Start a line with a dash (-) and it shows under &ldquo;What&rsquo;s included&rdquo; on the product page.</span></label>
        <p className="m-0 mt-4 border-t border-[#E3DFD9] pt-5 text-[11px] uppercase tracking-[.18em] text-lxsoft sm:col-span-2">Price</p>
        <label className={lab}>Who can open it
          <select name="access" defaultValue={p?.access ?? "paid"} className={field}><option value="paid">Paid</option><option value="donation">By donation</option><option value="free">Free</option></select>
        </label>
        <label className={lab}>Price (for Paid)<input name="price" inputMode="decimal" defaultValue={p ? (p.price_cents / 100).toFixed(2) : ""} placeholder="15.00" className={field} /></label>
        <label className={lab}>Sale price (optional)<input name="sale" inputMode="decimal" defaultValue={p?.sale_cents != null ? (p.sale_cents / 100).toFixed(2) : ""} placeholder="Leave blank when it's not on sale" className={field} /></label>
        <label className={lab}>How often it charges <span className="text-lxsoft">(memberships)</span>
          <select name="billing" defaultValue={p?.billing ?? "month"} className={field}>{Object.entries(BILLING).map(([k, b]) => <option key={k} value={k}>{b.label}</option>)}</select>
        </label>
        <p className="m-0 mt-4 border-t border-[#E3DFD9] pt-5 text-[11px] uppercase tracking-[.18em] text-lxsoft sm:col-span-2">Where it belongs</p>
        <label className={lab}>Collection<input name="collection" list="collections" defaultValue={p?.collection ?? ""} placeholder="Devotionals" className={field} /><datalist id="collections">{collections.map((c) => <option key={c} value={c} />)}</datalist></label>
        <label className={lab}>Category<input name="category" defaultValue={p?.category ?? ""} placeholder="Journals" className={field} /></label>
        <details className="border-t border-[#E3DFD9] pt-5 sm:col-span-2" open={!!(p?.stock != null || p?.variants?.length || p?.cost_cents || p?.barcode || p?.location)}>
          <summary className="cursor-pointer text-[13px] text-lxink">Inventory <span className="text-lxsoft">· for physical products: how many you have, item number, maker, cost, sizes or colours</span></summary>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={lab}>SKU (your own item number)<input name="sku" defaultValue={p?.sku ?? ""} placeholder="DM-001" className={field + " uppercase"} /></label>
            <label className={lab}>Vendor (who makes it)<input name="vendor" defaultValue={p?.vendor ?? ""} placeholder="You" className={field} /></label>
            <label className={lab}>How many you have <span className="text-lxsoft">(physical products)</span><input name="stock" inputMode="numeric" defaultValue={p?.stock ?? ""} placeholder="10" className={field} /></label>
            <label className={lab}>What one costs you<input name="cost" inputMode="decimal" defaultValue={p?.cost_cents != null ? (p.cost_cents / 100).toFixed(2) : ""} placeholder="6.00" className={field} /></label>
            <label className={lab}>Warn me when it drops to<input name="low_stock_at" inputMode="numeric" defaultValue={p?.low_stock_at ?? ""} placeholder="3" className={field} /></label>
            <label className={lab}>Barcode<input name="barcode" defaultValue={p?.barcode ?? ""} className={field} /></label>
            <label className={lab}>Where it&rsquo;s kept<input name="location" defaultValue={p?.location ?? ""} placeholder="Shelf B, home office" className={field} /></label>
            <div className={lab + " sm:col-span-2"}>Sizes or colours, each with its own count and price (optional). Leave the price empty to use the main price.
              <div className="grid gap-2 sm:grid-cols-2">
                {Array.from({ length: 6 }, (_, i) => (
                  <div key={i} className="flex gap-2">
                    <input name={`variant_name_${i}`} defaultValue={p?.variants?.[i]?.name ?? ""} placeholder={["Small", "Medium", "Large", "Sage", "Blush", "Ivory"][i]} className={field} />
                    <input name={`variant_qty_${i}`} defaultValue={p?.variants?.[i]?.stock ?? ""} inputMode="numeric" placeholder="Qty" className={field + " w-16"} />
                    <input name={`variant_price_${i}`} defaultValue={p?.variants?.[i]?.price_cents != null ? (p.variants![i].price_cents! / 100).toFixed(2) : ""} inputMode="decimal" placeholder="$ Price" className={field + " w-24"} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </details>
        <p className="m-0 mt-4 border-t border-[#E3DFD9] pt-5 text-[11px] uppercase tracking-[.18em] text-lxsoft sm:col-span-2">How they get it</p>
        <label className={lab}>Amazon link (Amazon only)<input name="external_url" defaultValue={p?.external_url ?? ""} className={field} /></label>
        <div className={lab}>The file they download<FileField storeId={storeId} current={p?.file_path ?? null} /></div>
        <input type="hidden" name="position" defaultValue={p?.position ?? 0} />
        <label className="flex items-center gap-2 text-[13.5px] sm:col-span-2"><input type="checkbox" name="active" defaultChecked={p ? p.active : true} />Show it in my store</label>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <SaveButton className="rounded-full bg-lxink px-6 py-2.5 text-[13.5px] text-white">{p ? "Save" : "Add it"}</SaveButton>
          <Link href="?" className="text-[13.5px] text-lxsoft">Cancel</Link>
          {p && <button formAction={deleteProduct.bind(null, storeId, p.id)} className="ml-auto text-[13px] text-lxsoft underline">Delete this product</button>}
        </div>
      </div>
    </form>
  )
}
