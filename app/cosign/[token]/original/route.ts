import { serveOriginal } from "@/lib/original-route"

export const dynamic = "force-dynamic"

export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  return serveOriginal((await params).token, "broker_token")
}
