import { readServices } from "@/lib/service-import"
export const dynamic = "force-dynamic"
export async function GET() {
  const r = await fetch("https://styleebyericam.as.me/schedule/f9015e3c", { headers: { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36", accept: "text/html" } })
  const html = await r.text()
  const items = readServices(html)
  const i = html.indexOf('"duration"')
  return Response.json({ status: r.status, url: r.url, len: html.length, durAt: i, around: i > 0 ? html.slice(Math.max(0, i - 300), i + 200) : html.slice(0, 600), count: items.length, items: items.map((s) => [s.category, s.name, s.minutes, s.price_cents, s.description.slice(0, 40)]) })
}
