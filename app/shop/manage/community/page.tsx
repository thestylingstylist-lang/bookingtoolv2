// Community › Members: who's in, who's active, who's gone quiet, and the roles she gives them.
import Link from "next/link"
import { formatInTimeZone } from "date-fns-tz"
import { ownerStore } from "../owner"
import Frame, { flat, hint } from "../frame"
import { communityTabs } from "../tabs"
import { storeMembers, stripeMembers } from "@/lib/store"
import { setMember } from "./actions"
import SaveButton from "@/app/save-button"

const DAY = 86400000
const ROLES = ["Member", "Host", "Leader", "Prayer partner", "Mentor", "Greeter"]
const tone: Record<string, string> = { Active: "bg-[#DDF5B5]", Quiet: "bg-[#F8D2BE]", New: "bg-[#D6E6EC]", Ended: "bg-[#ECE9E4]" }

export default async function Page({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const store = await ownerStore()
  const f = (await searchParams).f ?? "All"
  if (!store.stripe_account_id) {
    return <Frame kicker="Community" title="Members" tabs={communityTabs("Members")} action={<a href={`/store/${store.slug}/community`} target="_blank" rel="noopener" className="inline-flex rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline">Open my community</a>}><p className={hint}>Connect your payments in <a href="/shop/manage/settings" className="text-lxink">Settings</a>, and the people who join your community show up here.</p></Frame>
  }
  const [paying, records] = await Promise.all([stripeMembers(store), storeMembers(store.id)])
  const byEmail = new Map(records.map((r) => [r.email.toLowerCase(), r]))
  const now = Date.now()
  const people = paying.map((p) => {
    const r = byEmail.get(p.email)
    const seen = r?.last_seen ? new Date(r.last_seen).getTime() : 0
    const fresh = now - p.since * 1000 <= 14 * DAY
    const state = !p.active ? "Ended" : fresh ? "New" : seen && now - seen <= 14 * DAY ? "Active" : "Quiet"
    return { ...p, r, seen, state }
  }).sort((a, b) => Number(b.state !== "Ended") - Number(a.state !== "Ended") || (b.seen || 0) - (a.seen || 0))
  const count = (s: string) => people.filter((p) => p.state === s).length
  const live = people.filter((p) => p.state !== "Ended")
  const week = live.filter((p) => p.seen && now - p.seen <= 7 * DAY).length
  const shown = f === "All" ? live : people.filter((p) => p.state === f)
  const pills = [["All", live.length], ["Active", count("Active")], ["Quiet", count("Quiet")], ["New", count("New")], ["Ended", count("Ended")]].map(([l, c], i) => ({ href: `/shop/manage/community?f=${l}`, label: String(l), count: Number(c) || undefined, on: l === f, tone: i === 2 ? ("peach" as const) : ("green" as const) }))

  return (
    <Frame kicker="Community" title="Members" tabs={communityTabs("Members")} pills={pills} action={<a href={`/store/${store.slug}/community`} target="_blank" rel="noopener" className="inline-flex rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline">Open my community</a>}>
      <div className="flex flex-wrap gap-12 text-[13px] text-lxsoft">
        <p className="m-0"><b className="block font-lux text-[34px] font-normal text-lxink">{live.length}</b>members</p>
        <p className="m-0"><b className="block font-lux text-[34px] font-normal text-lxink">{week}</b>here this week</p>
        <p className="m-0"><b className="block font-lux text-[34px] font-normal text-lxink">{count("New")}</b>new in two weeks</p>
      </div>
      {shown.length === 0 ? (
        <p className={hint}>{people.length ? "No one here right now." : "No members yet. When someone joins, they appear here."}</p>
      ) : (
        <div className={flat}>
          <div className="hidden grid-cols-[2fr_1fr_.8fr_2.2fr] gap-4 border-b border-[#E3DFD9] py-3 text-[11px] uppercase tracking-[.16em] text-[#8a857d] md:grid"><span>Member</span><span>Last here</span><span>Status</span><span>Role and tags</span></div>
          {shown.map((p) => (
            <form key={p.email} action={setMember.bind(null, p.email)} className="grid items-center gap-3 border-b border-[#E3DFD9] py-3.5 text-[14px] last:border-0 md:grid-cols-[2fr_1fr_.8fr_2.2fr] md:gap-4">
              <span className="flex min-w-0 items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lxink font-lux text-[17px] text-white">{(p.r?.name || p.name || p.email)[0].toUpperCase()}</span>
                <span className="min-w-0"><span className="block truncate text-lxink">{p.r?.name || p.name || p.email}</span><span className="block truncate text-[12px] text-lxsoft">{p.email} · joined {formatInTimeZone(new Date(p.since * 1000), "America/New_York", "MMM d")}</span></span>
              </span>
              <span className="text-lxsoft">{p.seen ? (now - p.seen < DAY ? "Today" : formatInTimeZone(new Date(p.seen), "America/New_York", "MMM d")) : "Not yet"}</span>
              <span><em className={"rounded-full px-3 py-1 text-[12px] not-italic text-lxink " + tone[p.state]}>{p.state === "Ended" ? "Membership ended" : p.state}</em>{p.gift > 0 && <em className="ml-2 rounded-full bg-[#F3E7C9] px-3 py-1 text-[12px] not-italic text-lxink">Gifter · ${(p.gift / 100).toFixed(p.gift % 100 ? 2 : 0)}</em>}</span>
              <span className="flex flex-wrap items-center gap-2">
                <select name="role" defaultValue={p.r?.role ?? ""} aria-label="Role" className="rounded-full border-0 bg-[#F1EFEC] px-3 py-2 text-[13px] text-lxink">
                  {ROLES.map((r) => <option key={r} value={r === "Member" ? "" : r}>{r}</option>)}
                </select>
                <input name="tags" defaultValue={p.r?.tags?.join(", ") ?? ""} placeholder="Tags" aria-label="Tags" className="min-w-0 flex-1 border-0 border-b border-[#CFCBC3] bg-transparent px-0 py-1.5 text-[13px] outline-none focus:border-lxink" />
                <SaveButton className="rounded-full bg-lxink px-4 py-2 text-[12.5px] text-white">Save</SaveButton>
              </span>
            </form>
          ))}
        </div>
      )}
      <p className={hint}>Quiet means they haven&rsquo;t visited in two weeks. A Host can share posts even when posting is just for you. Roles show under their name in the community. <Link href="/shop/manage/community/settings" className="text-lxink">Community settings</Link></p>
    </Frame>
  )
}
