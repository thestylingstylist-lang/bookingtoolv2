// Reads a client list or an appointment history exported from another booking tool (Acuity first).
// Runs in the browser; the server only saves what it is handed.
import { parseCSV } from "./importer"

export type InPerson = { name: string; email: string; phone: string; notes: string }
export type InVisit = InPerson & { service: string; start: string; minutes: number; price_cents: number; paid_cents: number; canceled: boolean }
export type PeopleFile = { kind: "clients" | "appointments" | "none"; people: InPerson[]; visits: InVisit[] }

const money = (v: string | undefined) => { const n = parseFloat(String(v ?? "").replace(/[^0-9.]/g, "")); return Number.isFinite(n) ? Math.round(n * 100) : 0 }
const yes = (v: string | undefined) => /^(yes|true|1|y|canceled|cancelled)$/i.test(String(v ?? "").trim())

// "December 2, 2026 10:00 am", "2026-12-02 10:00", "12/2/2026 10:00 AM": read as the store's local clock, kept as plain text.
export function localTime(v: string): string | null {
  const s = String(v || "").trim()
  if (!s) return null
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{2})/)
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}T${m[4].padStart(2, "0")}:${m[5]}`
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})[ ,]+(\d{1,2}):(\d{2})\s*([ap]m)?/i)
  const months = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"]
  let y: number, mo: number, d: number, h: number, mi: number, ap: string | undefined
  if (m) { mo = +m[1]; d = +m[2]; y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; h = +m[4]; mi = +m[5]; ap = m[6] }
  else {
    const n = s.match(/^(?:[a-z]+,\s*)?([a-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})(?:\s+at)?\s+(\d{1,2}):(\d{2})\s*([ap]m)?/i)
    if (!n) return null
    mo = months.findIndex((x) => x.startsWith(n[1].toLowerCase().slice(0, 3))) + 1
    if (!mo) return null
    d = +n[2]; y = +n[3]; h = +n[4]; mi = +n[5]; ap = n[6]
  }
  if (ap) { const pm = ap.toLowerCase() === "pm"; if (h === 12) h = pm ? 12 : 0; else if (pm) h += 12 }
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null
  return `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}T${String(h).padStart(2, "0")}:${String(mi).padStart(2, "0")}`
}
const minutesBetween = (a: string, b: string | null) => { if (!b) return 0; const t = (x: string) => Date.parse(x + ":00Z"); const n = (t(b) - t(a)) / 60000; return n > 0 && n < 24 * 60 ? n : 0 }

export function readPeople(text: string): PeopleFile {
  const rows = parseCSV(text)
  if (rows.length < 2) return { kind: "none", people: [], visits: [] }
  const head = rows[0].map((h) => h.trim().toLowerCase())
  const col = (...names: string[]) => { for (const n of names) { const i = head.indexOf(n); if (i >= 0) return i } for (const n of names) { const i = head.findIndex((h) => h.includes(n)); if (i >= 0) return i } return -1 }
  const c = { first: col("first name", "firstname"), last: col("last name", "lastname"), name: col("name", "client name", "full name"), email: col("email", "e-mail"), phone: col("phone", "mobile"), notes: col("notes", "note"),
    start: col("start time", "start", "date"), end: col("end time", "end"), type: col("type", "appointment type", "service"), price: col("appointment price", "price"), paid: col("amount paid online", "paid"), cancel: col("canceled", "cancelled") }
  const at = (r: string[], i: number) => (i >= 0 ? String(r[i] ?? "").trim() : "")
  const person = (r: string[]): InPerson => ({
    name: ([at(r, c.first), at(r, c.last)].filter(Boolean).join(" ") || at(r, c.name)).slice(0, 80),
    email: at(r, c.email).toLowerCase().slice(0, 160), phone: at(r, c.phone).slice(0, 40), notes: at(r, c.notes).slice(0, 2000),
  })
  const visits = c.start >= 0 && c.type >= 0
  if (visits) {
    const out: InVisit[] = []
    for (const r of rows.slice(1)) {
      const p = person(r), start = localTime(at(r, c.start))
      if (!p.name || !start) continue
      out.push({ ...p, service: at(r, c.type).slice(0, 80), start, minutes: minutesBetween(start, localTime(at(r, c.end))) || 60, price_cents: money(at(r, c.price)), paid_cents: money(at(r, c.paid)), canceled: yes(at(r, c.cancel)) })
    }
    // Everyone in the history is a client too.
    const seen = new Map<string, InPerson>()
    for (const v of out) { const k = v.email || `${v.name}|${v.phone}`.toLowerCase(); if (!seen.has(k)) seen.set(k, { name: v.name, email: v.email, phone: v.phone, notes: "" }) }
    return { kind: "appointments", people: [...seen.values()], visits: out }
  }
  const people = rows.slice(1).map(person).filter((p) => p.name || p.email).map((p) => ({ ...p, name: p.name || p.email.split("@")[0] }))
  return people.length ? { kind: "clients", people, visits: [] } : { kind: "none", people: [], visits: [] }
}
