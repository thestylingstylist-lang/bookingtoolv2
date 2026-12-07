import { readFile } from "node:fs/promises"
import path from "node:path"
import { cookies } from "next/headers"
import { ACCESS_COOKIE, RESOURCES, readToken } from "@/lib/resources"

export const dynamic = "force-dynamic"

// The guide itself, only for someone with a valid 30-day access token.
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const res = RESOURCES.find((r) => r.slug === slug)
  if (!res) return new Response("Not found", { status: 404 })
  const fromLink = new URL(req.url).searchParams.get("access")
  const ok = readToken(fromLink) || readToken((await cookies()).get(ACCESS_COOKIE)?.value)
  if (!ok) return Response.redirect(new URL(`/resources/${slug}`, req.url), 303)
  try {
    const bytes = await readFile(path.join(process.cwd(), res.file))
    return new Response(bytes, {
      headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${res.title.replace(/[^\w\s-]/g, "").replace(/\s+/g, "-")}.pdf"`, "Cache-Control": "private, no-store" },
    })
  } catch {
    return new Response("This guide isn't available just now.", { status: 503 })
  }
}
