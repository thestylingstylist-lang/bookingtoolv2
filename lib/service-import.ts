// Reads a booking page (Acuity for now) and finds the service menu on it: name, type, price, time, description.
// Pure functions, so the reader can be checked without the network.

export type IncomingService = { key: string; name: string; category: string; minutes: number; price_cents: number; description: string; addon?: boolean }

// Only booking sites we know how to read. Keeps the server from fetching anything else.
export function bookingHost(raw: string): URL | null {
  try {
    const u = new URL(raw.trim().startsWith("http") ? raw.trim() : `https://${raw.trim()}`)
    if (u.protocol !== "https:" && u.protocol !== "http:") return null
    const h = u.hostname.toLowerCase()
    if (h.endsWith(".as.me") || h === "as.me" || h.endsWith("acuityscheduling.com")) {
      // A link to one category still lists everything from the start of the page.
      u.protocol = "https:"
      u.search = u.searchParams.get("owner") ? `?owner=${u.searchParams.get("owner")}` : ""
      u.pathname = u.pathname.replace(/\/category\/.*$/, "").replace(/\/appointment\/.*$/, "")
      u.hash = ""
      return u
    }
    return null
  } catch { return null }
}

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'", apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", bull: "•", hellip: "…" }
const entities = (s: string) => s.replace(/&(#\d+|#x[0-9a-f]+|[a-z]+\d?);/gi, (m, e: string) => {
  const k = e.toLowerCase()
  if (k.startsWith("#x")) return String.fromCodePoint(parseInt(k.slice(2), 16))
  if (k.startsWith("#") && k !== "#39") return String.fromCodePoint(parseInt(k.slice(1), 10))
  return ENT[k] ?? m
})
// Descriptions come as HTML. Keep the line breaks, drop the tags.
export function plain(html: string) {
  return entities(String(html || "")
    .replace(/<\s*br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|h\d)>/gi, "\n").replace(/<li[^>]*>/gi, "• ").replace(/<[^>]+>/g, ""))
    .replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim()
}
// "MIAMI HAIR EXPERIENCE" reads as shouting on a menu; "EM Luxury" stays as she wrote it.
const tidy = (s: string) => { const t = plain(s).replace(/\s+/g, " ").trim(); return t.length > 3 && t === t.toUpperCase() && /[A-Z]{3}/.test(t) ? t.toLowerCase().replace(/(^|[\s&/(-])([a-z])/g, (_, a, b) => a + b.toUpperCase()) : t }
const money = (v: unknown) => { const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/[$,]/g, "")); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0 }

// From a key's position, find the JSON object around it and parse it.
function objectAround(text: string, at: number): Record<string, unknown> | null {
  let depth = 0, start = -1
  for (let i = at; i >= 0 && at - i < 20000; i--) {
    const c = text[i]
    if (c === "}") depth++
    else if (c === "{") { if (depth === 0) { start = i; break } depth-- }
  }
  if (start < 0) return null
  let d = 0, str = false
  for (let i = start; i < text.length && i - start < 40000; i++) {
    const c = text[i]
    if (str) { if (c === "\\") i++; else if (c === '"') str = false; continue }
    if (c === '"') str = true
    else if (c === "{") d++
    else if (c === "}") { d--; if (d === 0) { try { return JSON.parse(text.slice(start, i + 1)) } catch { return null } } }
  }
  return null
}

function fromJson(text: string): IncomingService[] {
  const out = new Map<string, IncomingService>()
  const re = /"duration"\s*:/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    const o = objectAround(text, m.index)
    if (!o || typeof o.name !== "string" || !o.name.trim()) continue
    const minutes = Number(o.duration)
    if (!Number.isFinite(minutes) || minutes <= 0) continue
    if (o.private === true || o.active === false || o.active === "false") continue
    // Acuity add-ons (a mask, bangs, an extra bundle) carry no category. They come over as their own group.
    const addon = !("category" in o)
    const name = tidy(o.name), category = addon ? "Add-ons" : tidy(String(o.category ?? "")) || "Services"
    if (/\s-\s*duplicate$/i.test(name)) continue
    const key = `${category}|${name}`.toLowerCase()
    if (out.has(key)) continue
    out.set(key, { key, name: name.slice(0, 80), category: category.slice(0, 40), minutes: Math.min(720, Math.round(minutes)), price_cents: money(o.price), description: plain(String(o.description ?? "")).slice(0, 600), ...(addon ? { addon } : {}) })
  }
  return [...out.values()]
}

// When there's no data in the page, read the words: a name, then "3 hours 10 minutes @ $250.00", then the description.
function fromText(html: string): IncomingService[] {
  const lines = plain(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "")).split("\n").map((l) => l.replace(/^[•\s-]+/, "").trim()).filter(Boolean)
  const time = /^(?:(\d+)\s*hours?)?\s*(?:(\d+)\s*min(?:ute)?s?)?\s*(?:@\s*\$?([\d,]+(?:\.\d\d)?))?$/i
  const out: IncomingService[] = []
  let category = "Services"
  for (let i = 1; i < lines.length; i++) {
    const t = lines[i].match(time)
    if (!t || (!t[1] && !t[2])) continue
    const name = tidy(lines[i - 1])
    if (!name || name.length > 80) continue
    const desc: string[] = []
    for (let j = i + 1; j < lines.length && j < i + 25; j++) { if (j + 1 < lines.length && time.test(lines[j + 1]) && /\d/.test(lines[j + 1])) break; desc.push(lines[j]) }
    out.push({ key: `${category}|${name}|${i}`.toLowerCase(), name, category, minutes: Math.min(720, (parseInt(t[1] || "0") * 60) + parseInt(t[2] || "0")), price_cents: money(t[3]), description: desc.join("\n").slice(0, 600) })
  }
  return out
}

export function readServices(html: string): IncomingService[] {
  const a = fromJson(html)
  if (a.length) return a
  // Some pages carry the data inside a quoted string, with its quotes escaped.
  const b = fromJson(html.replace(/\\"/g, '"').replace(/\\\//g, "/"))
  if (b.length) return b
  return fromText(html)
}
