// A plain summary of the store for AI tools (the llms.txt convention): who they are, where, what they offer, how to book or buy.
import { storeBySlug, storeProducts, usd } from "@/lib/store"
import { services } from "@/lib/booking"
import { seoOf } from "@/lib/seo"

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const store = await storeBySlug((await params).slug)
  if (!store) return new Response("Not found", { status: 404 })
  const s = seoOf(store.seo)
  const url = `https://www.marvberry.com/store/${store.slug}`
  const [svcs, prods] = await Promise.all([services(store.id).catch(() => []), storeProducts(store.id).catch(() => [])])
  const place = [s.street, s.city, s.region, s.zip].filter(Boolean).join(", ")
  const lines = [
    `# ${store.name}`,
    "",
    `> ${s.description || store.intro || store.hero_subtitle || store.name}`,
    "",
    ...(s.about ? [s.about, ""] : []),
    ...(s.founder ? [`- Owner: ${s.founder}`] : []),
    ...(s.since ? [`- Since: ${s.since}`] : []),
    ...(place ? [`- Location: ${place}`] : []),
    ...(s.area ? [`- Serves: ${s.area}`] : []),
    ...(s.phone ? [`- Phone: ${s.phone}`] : []),
    ...(s.hours ? [`- Hours: ${s.hours.replace(/\n/g, "; ")}`] : []),
    `- Website: ${url}`,
    ...[s.instagram, s.facebook, s.tiktok, s.youtube].filter(Boolean).map((x) => `- Also at: ${x}`),
    "",
    ...(svcs.length ? ["## Services", "", ...svcs.map((v) => `- ${v.name}: ${usd(v.price_cents)}${v.description ? ` — ${v.description.replace(/\s+/g, " ").slice(0, 140)}` : ""}`), "", `Book: ${url}/book`, ""] : []),
    ...(prods.filter((p) => p.active && p.kind !== "membership").length ? ["## Shop", "", ...prods.filter((p) => p.active && p.kind !== "membership").slice(0, 40).map((p) => `- ${p.title}: ${usd(p.price_cents)}`), "", `Shop: ${url}/shop`, ""] : []),
  ]
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } })
}
