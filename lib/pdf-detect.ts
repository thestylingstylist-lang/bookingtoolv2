import "server-only"
import type { PdfField } from "@/lib/pdf-fields"
import { labelFor } from "@/lib/pdf-fields"

// Finds the blanks on a form by its printed labels ("Date:", "Dear", "Liquid Assets"), the
// same way "Find blanks for me" does in Templates. Used when Diana adds a form from the chat.
const LABELS: [string, string, boolean][] = [
  ["formal purchase offer -", "date", false],
  ["date:", "date", false],
  ["dear", "listing_agent", false],
  ["re:", "property_address", false],
  ["located at", "property_address", false],
  ["my client,", "client_name", false],
  ["informed that the", "client_name", false],
  ["following offer of", "offer_amount", false],
  ["purchase price:", "offer_amount", false],
  ["down payment:", "down_payment", false],
  ["deposit:", "deposit", false],
  ["commission of", "commission", false],
  ["current address", "client_address", true],
  ["name", "client_name", true],
  ["amount of financing", "financing_amount", true],
  ["mortgage company", "lender", true],
  ["total annual compensation", "annual_income", true],
  ["length of employment", "employment_length", true],
  ["estimated net worth", "net_worth", true],
  ["liquid assets", "liquid_assets", true],
  ["attorney name", "attorney_name", true],
  ["attorney email address", "attorney_email", true],
  ["attorney phone number", "attorney_phone", true],
]

export async function detectBlanks(bytes: Uint8Array): Promise<PdfField[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs")
  const doc = await pdfjs.getDocument({ data: bytes, useSystemFonts: true }).promise
  const out: PdfField[] = []
  for (let i = 0; i < Math.min(doc.numPages, 30); i++) {
    const p = await doc.getPage(i + 1)
    const vp = p.getViewport({ scale: 1 })
    const W = vp.width
    const H = vp.height
    const tc = await p.getTextContent()
    const hits: { key: string; x: number; top: number; fs: number; left: number }[] = []
    for (const raw of tc.items) {
      const it = raw as { str?: string; transform: number[]; width: number; height: number }
      const str = it.str ?? ""
      if (!str.trim()) continue
      const fs = Math.hypot(it.transform[2], it.transform[3]) || it.height || 11
      const charW = it.width / Math.max(1, str.length)
      const low = str.toLowerCase()
      for (const [phrase, key, whole] of LABELS) {
        const at = low.indexOf(phrase)
        if (at < 0) continue
        const rest = low.slice(at + phrase.length)
        if (whole && (low.replace(/[:\s]+$/, "").trim() !== phrase.replace(/:$/, "") || it.transform[4] > W * 0.4)) continue
        if (!whole && rest && !/^[\s:,]/.test(rest)) continue
        hits.push({ key, x: it.transform[4] + (at + phrase.length) * charW + fs * 0.6, top: H - (it.transform[5] + fs * 0.95), fs, left: it.transform[4] })
        break
      }
      if (/^\s*(yes|no)\s*$/i.test(str)) hits.push({ key: /yes/i.test(str) ? "financing_yes" : "financing_no", x: it.transform[4] - fs * 1.1, top: H - (it.transform[5] + fs * 0.95), fs, left: -1 })
    }
    // Rows of a table: their blanks line up in one column.
    const byLeft = new Map<number, typeof hits>()
    for (const h of hits.filter((x) => x.left >= 0)) byLeft.set(Math.round(h.left / 4), [...(byLeft.get(Math.round(h.left / 4)) ?? []), h])
    for (const g of byLeft.values()) if (g.length >= 3) {
      const col = Math.max(...g.map((x) => x.x)) + 12
      for (const x of g) x.x = col
    }
    for (const h of hits) {
      const box = h.key === "financing_yes" || h.key === "financing_no"
      const f: PdfField = {
        id: crypto.randomUUID(),
        key: h.key,
        label: labelFor(h.key),
        page: i,
        x: Math.max(0, h.x / W),
        y: Math.max(0, h.top / H),
        w: box ? (h.fs * 1.1) / W : Math.min(0.32, Math.max(0.12, (W * 0.9 - h.x) / W)),
        h: (h.fs * 1.3) / H,
        size: Math.round(Math.min(13, Math.max(8, h.fs))),
        cover: h.key === "lender",
      }
      if (!out.some((o) => o.page === i && o.key === f.key && Math.abs(o.y - f.y) < 0.02)) out.push(f)
    }
  }
  return out
}
