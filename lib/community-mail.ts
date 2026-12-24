import "server-only"
// The community's own emails, in the store's name, with her words.
import { sendEmail } from "@/lib/email"
import { community, fill, type CommunityEmailKey } from "@/lib/community"
import type { Store } from "@/lib/store"

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!)

export async function sendCommunityEmail(store: Store, key: CommunityEmailKey, to: string, vars: { first?: string; event?: string; when?: string }, link: { url: string; label: string }) {
  const c = community(store.community, store.name)
  const e = c.emails[key]
  if (!e.on) return false
  const v = { first: vars.first || "friend", community: c.name, event: vars.event ?? "", when: vars.when ?? "" }
  const subject = fill(e.subject, v)
  const body = fill(e.text, v)
  await sendEmail({
    to,
    subject,
    html: `${body.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("")}<p><a href="${link.url}" style="display:inline-block;background:#1F1E1C;color:#fff;padding:11px 22px;text-decoration:none">${esc(link.label)}</a></p>`,
    text: `${body}\n\n${link.label}: ${link.url}`,
    fromName: store.name,
    ...(store.contact_email || store.owner_email ? { replyTo: (store.contact_email || store.owner_email)! } : {}),
  })
  return true
}
