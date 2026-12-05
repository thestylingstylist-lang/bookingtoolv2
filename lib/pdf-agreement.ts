import "server-only"
import { readFile } from "node:fs/promises"
import path from "node:path"
import type { SupabaseClient } from "@supabase/supabase-js"
import { PDFDocument, StandardFonts, rgb } from "pdf-lib"
import fontkit from "@pdf-lib/fontkit"
import { createAdminClient } from "@/lib/supabase/admin"
import { fillPdf } from "@/lib/pdf-fill"
import { isCustom, isSignKey, labelFor, type PdfField } from "@/lib/pdf-fields"
import { agreementAuto, toAgreementSettings } from "@/lib/agreement"

// Agreements on the broker's own PDF. The form keeps its logo, layout and footer:
// Marvberry only writes the client's details into the blanks, then each signature
// and date into its spot as people sign.

const BUCKET = "client-docs"
export type PdfAgreementForm = { id: string; title: string; file_path: string; fields: PdfField[] }

// The agent's agreement form, if they've added one (quietly none if PDF agreements aren't switched on).
export async function agreementPdfFor(db: SupabaseClient, agentId: string, id?: string): Promise<PdfAgreementForm | null> {
  try {
    let q = db.from("pdf_templates").select("id, title, file_path, fields").eq("agent_id", agentId).eq("kind", "agreement")
    if (id) q = q.eq("id", id)
    const { data, error } = await q.order("created_at", { ascending: false }).limit(1)
    if (error || !data?.length) return null
    const r = data[0] as Record<string, unknown>
    return { id: r.id as string, title: r.title as string, file_path: r.file_path as string, fields: (r.fields as PdfField[]) ?? [] }
  } catch {
    return null
  }
}

const norm = (s: string) => s.toLowerCase().replace(/[’']/g, "").replace(/[^a-z0-9]/g, "")

// Everything Marvberry can write in on its own, from the client's file and the agent's Settings.
async function autoValues(db: SupabaseClient, agentId: string, clientId: string): Promise<{ values: Record<string, string>; email: string | null } | null> {
  const one = async (q: PromiseLike<{ data: unknown; error: unknown }>) => {
    try {
      const r = await q
      return r.error ? null : (r.data as Record<string, unknown> | null)
    } catch {
      return null
    }
  }
  const [client, agent, terms, commission, broker] = await Promise.all([
    one(db.from("clients").select("first_name, last_name, email, phone, address").eq("id", clientId).maybeSingle()),
    one(db.from("agents").select("full_name, business_name, timezone").eq("id", agentId).maybeSingle()),
    one(db.from("agents").select("agreement_days, agreement_exclusive").eq("id", agentId).maybeSingle()),
    one(db.from("agents").select("default_commission").eq("id", agentId).maybeSingle()),
    one(db.from("agents").select("broker_name").eq("id", agentId).maybeSingle()),
  ])
  if (!client) return null
  const tz = (agent?.timezone as string) || "America/New_York"
  const terms2 = agreementAuto(toAgreementSettings(terms), tz)
  const today = new Intl.DateTimeFormat("en-US", { timeZone: tz, month: "long", day: "numeric", year: "numeric" }).format(new Date())
  const s = (v: unknown) => (typeof v === "string" ? v.trim() : "")
  return {
    email: s(client.email) || null,
    values: {
      date: today,
      client_name: `${s(client.first_name)} ${s(client.last_name)}`.trim(),
      client_address: s(client.address),
      client_email: s(client.email),
      client_phone: s(client.phone),
      agent_name: s(agent?.full_name),
      brokerage: s(agent?.business_name),
      broker_name: s(broker?.broker_name),
      commission: s(commission?.default_commission),
      end_date: terms ? terms2["end date"] : "",
      exclusive: terms ? terms2["exclusive or non-exclusive"] : "",
    },
  }
}

// The blanks on the form, each with its value, or a list of what's still missing.
export async function pdfAgreementValues(
  db: SupabaseClient,
  agentId: string,
  clientId: string,
  form: PdfAgreementForm,
  deal: Record<string, string>,
): Promise<{ ok: true; values: Record<string, string>; email: string | null } | { ok: false; missing: string[] } | null> {
  const base = await autoValues(db, agentId, clientId)
  if (!base) return null
  const given: Record<string, string> = {}
  for (const [k, v] of Object.entries(deal ?? {})) given[norm(k)] = String(v ?? "").trim()
  const values: Record<string, string> = {}
  const missing: string[] = []
  for (const f of form.fields) {
    if (isSignKey(f.key) || f.key in values) continue
    const label = labelFor(f.key)
    const v = given[norm(label)] || given[norm(f.key)] || (isCustom(f.key) ? "" : base.values[f.key] ?? "")
    if (v) values[f.key] = v
    else if (!missing.includes(label)) missing.push(label)
  }
  return missing.length ? { ok: false, missing } : { ok: true, values, email: base.email }
}

// The form with the client's details written in: what the agent reviews and the client signs.
export async function filledAgreementPdf(form: PdfAgreementForm, values: Record<string, string>): Promise<Uint8Array | null> {
  const { data: file } = await createAdminClient().storage.from(BUCKET).download(form.file_path)
  if (!file) return null
  return fillPdf(new Uint8Array(await file.arrayBuffer()), form.fields.filter((f) => !isSignKey(f.key)), values)
}

// Keep the filled form in the client's file, ready for signing.
export async function saveSourcePdf(agentId: string, clientId: string, bytes: Uint8Array): Promise<string | null> {
  const p = `${agentId}/${clientId}/source/${crypto.randomUUID()}.pdf`
  const { error } = await createAdminClient().storage.from(BUCKET).upload(p, bytes, { contentType: "application/pdf", upsert: false })
  if (error) {
    console.error("[pdf-agreement] source upload failed:", error.message)
    return null
  }
  return p
}

export type StampSigner = { who: "agent" | "broker" | "client"; role: string; name: string; at: string; ip?: string | null }

function when(iso: string, tz: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: tz || "America/New_York", month: "long", day: "numeric", year: "numeric" }).format(new Date(iso))
}
function stamp(iso: string, tz: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: tz || "America/New_York", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(new Date(iso))
}

// The final signed copy: the broker's own form, each signature written in script where it
// belongs and its date beside it, then a signature record on a last page.
export async function stampSignedPdf(o: { source: Uint8Array; fields: PdfField[]; signers: StampSigner[]; tz: string; title: string; docId: string }): Promise<Uint8Array> {
  const doc = await PDFDocument.load(o.source, { ignoreEncryption: true })
  doc.registerFontkit(fontkit)
  const font = (f: string) => readFile(path.join(process.cwd(), "assets/fonts", f))
  const [sigB, regB, semiB] = await Promise.all([font("MrsSaintDelafield-Regular.ttf"), font("CormorantGaramond-Regular.ttf"), font("CormorantGaramond-SemiBold.ttf")])
  const fSig = await doc.embedFont(sigB, { subset: true })
  const fReg = await doc.embedFont(regB, { subset: true })
  const fSemi = await doc.embedFont(semiB, { subset: true })
  // Dates match what Marvberry writes in the other blanks.
  const fDate = await doc.embedFont(StandardFonts.Helvetica)
  const INK = rgb(0.08, 0.08, 0.1)
  const SOFT = rgb(0.4, 0.38, 0.35)
  const pages = doc.getPages()
  const by = new Map(o.signers.map((s) => [s.who, s]))
  for (const f of o.fields) {
    if (!isSignKey(f.key)) continue
    const who = f.key.replace(/^sig_/, "").replace(/_date$/, "") as StampSigner["who"]
    const s = by.get(who)
    const page = pages[f.page]
    if (!s || !page) continue
    const { width, height } = page.getSize()
    const x = f.x * width
    const w = f.w * width
    const h = f.h * height
    const yTop = height - f.y * height
    if (f.cover) page.drawRectangle({ x: x - 1, y: yTop - h - 1, width: w + 2, height: h + 2, color: rgb(1, 1, 1) })
    const isDate = f.key.endsWith("_date")
    const text = isDate ? when(s.at, o.tz) : s.name
    const fnt = isDate ? fDate : fSig
    let size = isDate ? f.size || 11 : Math.max(14, Math.min(28, h * 1.1))
    while (size > 7 && fnt.widthOfTextAtSize(text, size) > w) size -= 0.5
    page.drawText(text, { x, y: yTop - h + Math.max(1, (h - size) / 2) + size * 0.22, size, font: fnt, color: INK })
  }
  // The signature record: who signed, when, and from where.
  const first = pages[0]
  const { width: W, height: H } = first ? first.getSize() : { width: 612, height: 792 }
  const last = doc.addPage([W, H])
  const M = 66
  let y = H - M
  last.drawText(o.title, { x: M, y, size: 20, font: fSemi, color: INK })
  y -= 26
  last.drawText("Signature record", { x: M, y, size: 13, font: fSemi, color: INK })
  y -= 30
  for (const s of o.signers) {
    last.drawText(s.role, { x: M, y, size: 10, font: fReg, color: SOFT })
    y -= 30
    last.drawText(s.name, { x: M + 4, y, size: 26, font: fSig, color: INK })
    y -= 10
    last.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: INK })
    y -= 14
    last.drawText(`${s.name}, signed electronically ${stamp(s.at, o.tz)}${s.ip ? ` from ${s.ip}` : ""}`, { x: M, y, size: 9.5, font: fReg, color: SOFT })
    y -= 34
  }
  last.drawText(`Document ${o.docId}`, { x: M, y: Math.max(M, y), size: 9, font: fReg, color: SOFT })
  return doc.save()
}
