// Her community at a glance: who's active, who's gone quiet, and the roles and tags she gives them.
import { formatInTimeZone } from "date-fns-tz"
import { storeMembers, stripeMembers, type Store } from "@/lib/store"
import { saveMember } from "@/app/admin/stores/actions"
import SaveButton from "@/app/save-button"

const card = "rounded-2xl bg-white/85 p-6 shadow-sm"
const input = "rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-sm"
const DAY = 86400000
const ROLES = ["", "Leader", "Prayer partner", "Moderator", "Mentor", "Greeter"]

export default async function Community({ store }: { store: Store }) {
  const [paying, records] = await Promise.all([stripeMembers(store), storeMembers(store.id)])
  if (!store.stripe_account_id) return null
  const byEmail = new Map(records.map((r) => [r.email.toLowerCase(), r]))
  const now = Date.now()
  const people = paying.map((p) => {
    const r = byEmail.get(p.email)
    const seen = r?.last_seen ? new Date(r.last_seen).getTime() : 0
    const state = !p.active ? "Membership ended" : seen && now - seen <= 30 * DAY ? "Active" : "Quiet"
    return { ...p, record: r, seen, state }
  }).sort((a, b) => (b.seen || 0) - (a.seen || 0))
  const active = people.filter((p) => p.state === "Active").length
  const quiet = people.filter((p) => p.state === "Quiet").length
  const ended = people.filter((p) => p.state === "Membership ended").length

  return (
    <section className={card}>
      <h2 className="text-lg font-semibold">Your community</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div><p className="text-xs text-neutral-500">Active</p><p className="text-3xl font-semibold">{active}</p><p className="text-xs text-neutral-500">Came by in the last 30 days</p></div>
        <div><p className="text-xs text-neutral-500">Quiet</p><p className="text-3xl font-semibold">{quiet}</p><p className="text-xs text-neutral-500">Members who haven&rsquo;t come by in 30 days</p></div>
        <div><p className="text-xs text-neutral-500">Membership ended</p><p className="text-3xl font-semibold">{ended}</p></div>
      </div>
      <div className="mt-6 divide-y divide-neutral-200 border-y border-neutral-200">
        {people.length === 0 && <p className="py-4 text-sm text-neutral-600">No members yet. When someone joins, they appear here.</p>}
        {people.map((p) => (
          <form key={p.email} action={saveMember.bind(null, store.id, p.email)} className="grid gap-2 py-3 text-sm sm:grid-cols-[1fr_auto_auto_auto_auto] sm:items-center sm:gap-3">
            <div>
              <b className="font-medium">{p.name || p.email}</b>
              <span className="block text-xs text-neutral-500">{p.state}{p.seen ? ` · last here ${formatInTimeZone(new Date(p.seen), "America/New_York", "MMM d")}` : ""}</span>
            </div>
            <select name="role" defaultValue={p.record?.role ?? ""} className={input} aria-label="Role">
              {ROLES.map((r) => <option key={r} value={r}>{r || "No role"}</option>)}
            </select>
            <input name="tags" defaultValue={p.record?.tags?.join(", ") ?? ""} placeholder="Tags, like Faithful, Encourager" className={`${input} w-56`} aria-label="Tags" />
            <SaveButton className="rounded-lg bg-neutral-900 px-3 py-1.5 text-white">Save</SaveButton>
            <span />
          </form>
        ))}
      </div>
      <p className="mt-3 text-xs text-neutral-500">Roles and tags show under the member&rsquo;s name in the members&rsquo; area.</p>
    </section>
  )
}
