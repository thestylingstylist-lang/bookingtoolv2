// Moving from another platform: read the products file an owner downloads from Shopify, Squarespace or Wix,
// and turn it into Marvberry products. Runs in the browser, so nothing is sent until she says "bring them over".

export type Platform = "shopify" | "squarespace" | "wix" | "other"
export type Incoming = {
  key: string
  title: string
  description: string
  price_cents: number
  sale_cents: number | null
  images: string[]
  stock: number | null
  sku: string | null
  category: string | null
  vendor: string | null
  variants: { name: string; stock: number | null; price_cents?: number }[]
  active: boolean
}

// A CSV reader that copes with quotes, commas and line breaks inside quotes.
export function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cell = "", q = false
  const s = text.replace(/^\uFEFF/, "")
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') q = false
      else cell += c
    } else if (c === '"') q = true
    else if (c === ",") { row.push(cell); cell = "" }
    else if (c === "\n" || c === "\r") { if (c === "\r" && s[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = "" }
    else cell += c
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  return rows.filter((r) => r.some((x) => x.trim()))
}

const plain = (html: string) => html.replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|h\d)>/gi, "\n").replace(/<li[^>]*>/gi, "• ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "’").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim()
const money = (v: string | undefined) => { const n = parseFloat(String(v ?? "").replace(/[^0-9.]/g, "")); return Number.isFinite(n) ? Math.round(n * 100) : 0 }
const int = (v: string | undefined) => { const n = parseInt(String(v ?? "").replace(/[^0-9-]/g, "")); return Number.isFinite(n) ? n : null }

export function detect(head: string[]): Platform {
  const h = head.map((x) => x.trim().toLowerCase())
  if (h.includes("handle") && h.includes("variant price")) return "shopify"
  if (h.includes("hosted image urls") || (h.includes("product id") && h.includes("product page"))) return "squarespace"
  if (h.includes("handleid") && h.includes("fieldtype")) return "wix"
  return "other"
}

export function readProducts(text: string): { platform: Platform; items: Incoming[] } {
  const rows = parseCSV(text)
  if (rows.length < 2) return { platform: "other", items: [] }
  const head = rows[0].map((x) => x.trim())
  const platform = detect(head)
  const recs = rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h.toLowerCase(), (r[i] ?? "").trim()])) as Record<string, string>)
  const items = platform === "shopify" ? shopify(recs) : platform === "squarespace" ? squarespace(recs) : platform === "wix" ? wix(recs) : other(recs)
  return { platform, items: items.filter((p) => p.title).slice(0, 500) }
}

// Shopify: one row per variant and per extra photo, grouped by Handle.
function shopify(recs: Record<string, string>[]): Incoming[] {
  const by = new Map<string, Incoming>()
  for (const r of recs) {
    const key = r["handle"]
    if (!key) continue
    let p = by.get(key)
    if (!p) {
      if (!r["title"]) continue
      const price = money(r["variant price"]), was = money(r["variant compare at price"])
      p = { key, title: r["title"], description: plain(r["body (html)"] ?? ""), price_cents: was > price ? was : price, sale_cents: was > price ? price : null, images: [], stock: null, sku: r["variant sku"] || null, category: r["type"] || r["product category"]?.split(">").pop()?.trim() || null, vendor: r["vendor"] || null, variants: [], active: (r["status"] || "active").toLowerCase() !== "archived" && (r["published"] || "true").toLowerCase() !== "false" }
      by.set(key, p)
    }
    const img = r["image src"] || r["variant image"]
    if (img && !p.images.includes(img)) p.images.push(img)
    const opt = [r["option1 value"], r["option2 value"], r["option3 value"]].filter((x) => x && x !== "Default Title").join(" / ")
    const qty = int(r["variant inventory qty"])
    if (opt) p.variants.push({ name: opt.slice(0, 40), stock: qty, price_cents: money(r["variant price"]) })
    if (qty !== null) p.stock = (p.stock ?? 0) + qty
  }
  return [...by.values()]
}

// Squarespace: a product row, then rows for its other variants with the same Product ID.
function squarespace(recs: Record<string, string>[]): Incoming[] {
  const by = new Map<string, Incoming>()
  for (const r of recs) {
    const key = r["product id"] || r["product id [non editable]"] || r["title"]
    if (!key) continue
    let p = by.get(key)
    if (!p) {
      if (!r["title"]) continue
      const price = money(r["price"]), sale = money(r["sale price"])
      const onSale = (r["on sale"] || "").toLowerCase() === "yes" && sale > 0 && sale < price
      p = { key, title: r["title"], description: plain(r["description"] ?? ""), price_cents: price, sale_cents: onSale ? sale : null, images: (r["hosted image urls"] || "").split(/\s+/).filter((u) => /^https?:\/\//.test(u)), stock: null, sku: r["sku"] || null, category: (r["categories"] || "").split(",")[0]?.trim() || null, vendor: null, variants: [], active: (r["visible"] || "yes").toLowerCase() !== "no" }
      by.set(key, p)
    }
    const opt = [r["option value 1"], r["option value 2"], r["option value 3"]].filter(Boolean).join(" / ")
    const qty = (r["stock"] || "").toLowerCase() === "unlimited" ? null : int(r["stock"])
    const own = (r["on sale"] || "").toLowerCase() === "yes" && money(r["sale price"]) ? money(r["sale price"]) : money(r["price"])
    if (opt) p.variants.push({ name: opt.slice(0, 40), stock: qty, ...(own ? { price_cents: own } : {}) })
    if (qty !== null) p.stock = (p.stock ?? 0) + qty
  }
  return [...by.values()]
}

// Wix: a "Product" row with its photos, then "Variant" rows.
function wix(recs: Record<string, string>[]): Incoming[] {
  const by = new Map<string, Incoming>()
  const wixImg = (v: string) => (/^https?:\/\//.test(v) ? v : `https://static.wixstatic.com/media/${v}`)
  for (const r of recs) {
    const key = r["handleid"]
    if (!key) continue
    if ((r["fieldtype"] || "").toLowerCase() === "product") {
      const price = money(r["price"])
      const off = money(r["discountvalue"])
      const sale = (r["discountmode"] || "").toUpperCase() === "PERCENT" ? Math.round(price * (1 - parseFloat(r["discountvalue"] || "0") / 100)) : off ? price - off : 0
      const inv = r["inventory"]
      by.set(key, { key, title: r["name"], description: plain(r["description"] ?? ""), price_cents: price, sale_cents: sale > 0 && sale < price ? sale : null, images: (r["productimageurl"] || "").split(";").map((x) => x.trim()).filter(Boolean).map(wixImg), stock: /^\d+$/.test(inv || "") ? int(inv) : null, sku: r["sku"] || null, category: (r["collection"] || "").split(";")[0]?.trim() || null, vendor: r["brand"] || null, variants: [], active: (r["visible"] || "true").toLowerCase() !== "false" })
    } else {
      const p = by.get(key)
      if (!p) continue
      const opt = [r["productoptiondescription1"], r["productoptiondescription2"]].filter(Boolean).join(" / ")
      const extra = money(r["surcharge"])
      if (opt) p.variants.push({ name: opt.slice(0, 40), stock: /^\d+$/.test(r["inventory"] || "") ? int(r["inventory"]) : null, ...(extra ? { price_cents: (p.sale_cents ?? p.price_cents) + extra } : {}) })
    }
  }
  return [...by.values()]
}

// Any other sheet: look for a name, a price and a photo column by their usual names.
function other(recs: Record<string, string>[]): Incoming[] {
  const pick = (r: Record<string, string>, ks: string[]) => { for (const k of Object.keys(r)) if (ks.some((x) => k.includes(x))) return r[k]; return "" }
  return recs.map((r, i) => ({ key: String(i), title: pick(r, ["title", "name", "product"]), description: plain(pick(r, ["description", "body", "details"])), price_cents: money(pick(r, ["price", "cost", "amount"])), sale_cents: null, images: pick(r, ["image", "photo", "picture"]).split(/[\s;,]+/).filter((u) => /^https?:\/\//.test(u)), stock: int(pick(r, ["stock", "inventory", "quantity", "qty"])), sku: pick(r, ["sku"]) || null, category: pick(r, ["category", "type", "collection"]) || null, vendor: pick(r, ["vendor", "brand"]) || null, variants: [], active: true }))
}
