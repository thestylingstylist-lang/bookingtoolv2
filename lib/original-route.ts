import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"
import { sourcePdfOf } from "@/lib/signing"

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// The broker's own PDF, filled in, as it's being signed. Reached only by the private link.
export async function serveOriginal(token: string, column: "sign_token" | "broker_token"): Promise<Response> {
  if (!UUID_RE.test(token)) return new Response("Not found", { status: 404 })
  const admin = createAdminClient()
  const { data: doc } = await admin.from("documents").select("id, status").eq(column, token).maybeSingle()
  // The client sees it only once it's theirs to sign.
  if (!doc || (column === "sign_token" && doc.status === "draft")) return new Response("Not found", { status: 404 })
  const src = await sourcePdfOf(doc.id as string)
  if (!src) return new Response("Not found", { status: 404 })
  const { data: file } = await admin.storage.from("client-docs").download(src.path)
  if (!file) return new Response("Not found", { status: 404 })
  return new Response(Buffer.from(await file.arrayBuffer()), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": "inline", "Cache-Control": "private, no-store" },
  })
}
