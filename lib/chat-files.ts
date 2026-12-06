import "server-only"
import type { SupabaseClient } from "@supabase/supabase-js"
import { createAdminClient } from "@/lib/supabase/admin"
import { uploadImage } from "@/lib/branding"
import { detectBlanks } from "@/lib/pdf-detect"

// Files the agent drops into the chat with Diana. They land in the agent's own chat folder;
// Diana reads them and puts them to work where they belong.
const BUCKET = "client-docs"
export const chatFolder = (agentId: string) => `chat/${agentId}/`

export function ownsChatFile(agentId: string, path: string) {
  return path.startsWith(chatFolder(agentId)) && !path.includes("..")
}

async function bytesOf(path: string): Promise<{ bytes: Uint8Array; type: string } | null> {
  const { data } = await createAdminClient().storage.from(BUCKET).download(path)
  if (!data) return null
  return { bytes: new Uint8Array(await data.arrayBuffer()), type: data.type || "" }
}

const nameOf = (path: string) => path.split("/").pop()!.replace(/^[0-9a-f-]{36}-/, "")
const isPdf = (path: string, type: string) => type === "application/pdf" || /\.pdf$/i.test(path)

export async function useAttachment(
  db: SupabaseClient,
  agentId: string,
  input: { file: string; use: string; client_id?: string; title?: string },
): Promise<string> {
  const path = String(input.file ?? "")
  if (!ownsChatFile(agentId, path)) return "That file isn't one the agent attached here."
  const f = await bytesOf(path)
  if (!f) return "The file couldn't be opened just now. Say so in one line."
  const title = String(input.title ?? "").trim().slice(0, 120) || nameOf(path).replace(/\.[a-z0-9]+$/i, "")
  const admin = createAdminClient()

  switch (input.use) {
    case "card_logo":
    case "card_headshot": {
      const kind = input.use === "card_logo" ? "logo" : "headshot"
      try {
        const url = await uploadImage(agentId, kind, new File([Buffer.from(f.bytes)], nameOf(path), { type: f.type || "image/jpeg" }))
        if (!url) return "That file isn't an image. Ask for a JPG or PNG."
        const { error } = await db.from("agents").update(kind === "logo" ? { logo_url: url } : { headshot_url: url }).eq("id", agentId)
        return error ? "The image uploaded, but didn't save to the card. Say so in one line." : `Done: the ${kind} is on the card.`
      } catch (e) {
        return e instanceof Error ? `${e.message} Say so in one line.` : "That image couldn't be used. Say so in one line."
      }
    }
    case "offer_form":
    case "agreement_form": {
      if (!isPdf(path, f.type)) return "Forms need to be a PDF. Ask for the PDF."
      const id = crypto.randomUUID()
      const dest = `templates/${agentId}/${id}.pdf`
      const { error: upErr } = await admin.storage.from(BUCKET).upload(dest, f.bytes, { contentType: "application/pdf" })
      if (upErr) return "The form couldn't be saved just now. Say so in one line."
      let fields: Awaited<ReturnType<typeof detectBlanks>> = []
      try {
        fields = await detectBlanks(f.bytes)
      } catch (e) {
        console.error("[chat-files] blank detection skipped:", e)
      }
      const kind = input.use === "agreement_form" ? "agreement" : "offer"
      const { error } = await db.from("pdf_templates").insert({ id, agent_id: agentId, title, file_path: dest, fields, kind })
      if (error) return "The form couldn't be added to Templates. Say so in one line."
      const labels = [...new Set(fields.map((x) => x.label))]
      return `Added "${title}" to Templates for ${kind === "agreement" ? "client agreements" : "offers"}, with ${labels.length ? `these blanks placed: ${labels.join(", ")}` : "no blanks found yet"}. Tell the agent in one line, and that they can check the spots in Templates (link /templates/pdf/${id}).${kind === "agreement" ? " Signature and date spots still need marking there." : ""}`
    }
    case "client_document": {
      const cid = String(input.client_id ?? "")
      const { data: c } = await db.from("clients").select("id, agent_id").eq("id", cid).maybeSingle()
      if (!c) return "No client with that id. Use find_client first."
      const docId = crypto.randomUUID()
      const ext = nameOf(path).match(/\.[a-z0-9]+$/i)?.[0] ?? ""
      // Use the item already on their list when the title matches; otherwise add one.
      const { data: list } = await db.from("collected_docs").select("id, title, file_path").eq("client_id", cid)
      const k = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "")
      const match = ((list ?? []) as { id: string; title: string; file_path: string | null }[]).find((d) => !d.file_path && k(d.title) === k(title))
      const target = match?.id ?? docId
      const dest = `${agentId}/${cid}/${target}-${Date.now()}${ext}`
      const { error: upErr } = await admin.storage.from(BUCKET).upload(dest, f.bytes, { contentType: f.type || "application/octet-stream" })
      if (upErr) return "The document couldn't be saved just now. Say so in one line."
      const row = { received: true, received_at: new Date().toISOString(), file_path: dest, file_name: nameOf(path).slice(0, 200) }
      const { error } = match
        ? await db.from("collected_docs").update(row).eq("id", match.id)
        : await db.from("collected_docs").insert({ id: docId, client_id: cid, agent_id: agentId, title, ...row })
      return error ? "The document couldn't be filed. Say so in one line." : `Filed "${title}" in the client's documents, marked received.`
    }
    case "card_guide": {
      if (!isPdf(path, f.type)) return "The guide needs to be a PDF. Ask for the PDF."
      const dest = `guides/${agentId}/${crypto.randomUUID()}.pdf`
      const { error: upErr } = await admin.storage.from(BUCKET).upload(dest, f.bytes, { contentType: "application/pdf" })
      if (upErr) return "The guide couldn't be saved just now. Say so in one line."
      const { error } = await db.from("agents").update({ guide_path: dest, guide_title: title.slice(0, 80) }).eq("id", agentId)
      return error ? "The guide couldn't be added to the card. Say so in one line." : `Done: "${title}" is the free guide on the card.`
    }
  }
  return "Say what this file is for: the card (logo, headshot or guide), an offer or agreement form, or a client's document."
}
