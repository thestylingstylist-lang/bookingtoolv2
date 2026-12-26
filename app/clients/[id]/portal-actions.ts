"use server"

import { randomUUID } from "crypto"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { sendEmail } from "@/lib/email"
import { portalLinkEmail } from "@/lib/portal-email"
import { agentCard } from "@/lib/agent-card"
import { suiteName } from "@/lib/suite"

const SITE = "https://www.marvberry.com"

// Email the client their private portal link.
export async function sendPortalLink(formData: FormData): Promise<void> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/agents")

  const clientId = String(formData.get("clientId") ?? "")
  if (!clientId) redirect("/clients")

  const [{ data: client }, { data: agent }] = await Promise.all([
    supabase.from("clients").select("first_name, email, portal_token, client_type").eq("id", clientId).maybeSingle(),
    supabase.from("agents").select("full_name, business_name").eq("id", user.id).maybeSingle(),
  ])
  if (!client) redirect("/clients")
  if (!client.email) redirect(`/clients/${clientId}?doc=portalnoemail`)

  // A client without a private code would get a dead link, so give them one first.
  let token = client.portal_token as string | null
  if (!token) {
    token = randomUUID()
    const { error } = await supabase.from("clients").update({ portal_token: token }).eq("id", clientId)
    if (error) redirect(`/clients/${clientId}?doc=portalfail`)
  }

  // Always the real site, never whatever address the realtor happened to be on.
  const link = `${SITE}/portal/${token}`

  const agentName = agent?.full_name || agent?.business_name || "Your agent"
  const mail = portalLinkEmail({ clientFirstName: client.first_name ?? "", agentName, brokerage: agent?.business_name || undefined, link, suite: suiteName(client.client_type) })
  const ok = await sendEmail({
    to: client.email,
    ...mail,
    fromName: agentName,
    card: await agentCard(user.id),
    replyTo: user.email ?? undefined,
  })
  // Remember it went out, so the client page can move on to the next action.
  // (Column arrives with suite-sent.sql; a failure here changes nothing.)
  if (ok) await supabase.from("clients").update({ portal_sent_at: new Date().toISOString() }).eq("id", clientId)
  redirect(`/clients/${clientId}?doc=${ok ? "portalsent" : "portalfail"}`)
}
