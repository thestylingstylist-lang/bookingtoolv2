// A digital product's file, for a signed-in member who bought it. The link it hands out lasts two minutes.
// ?view=1 opens it in the browser (a PDF to read) instead of saving it.
import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { storeBySlug, storeProducts, readToken, memberCookie, ownedBy, fileLink } from "@/lib/store"

export async function GET(req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) {
  const { slug, id } = await params
  const back = new URL(`/store/${slug}/members`, req.url)
  const view = new URL(req.url).searchParams.get("view") === "1"
  const store = await storeBySlug(slug)
  const me = readToken<{ s: string; e: string; x: number }>((await cookies()).get(memberCookie(slug))?.value)
  if (!store || !me || me.s !== slug) return NextResponse.redirect(back, 303)
  const p = (await storeProducts(store.id, true)).find((x) => x.id === id)
  if (!p?.file_path) return NextResponse.redirect(back, 303)
  const owned = await ownedBy(store, me.e)
  if (!owned.productIds.has(p.id)) return NextResponse.redirect(back, 303)
  const ext = p.file_path.split(".").pop()
  const link = await fileLink(p.file_path, `${p.title.replace(/[^\w\s-]/g, "").trim() || "download"}.${ext}`, view)
  return link ? NextResponse.redirect(link, 303) : NextResponse.redirect(back, 303)
}
