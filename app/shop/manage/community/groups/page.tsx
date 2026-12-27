// Community › Groups: smaller circles inside her community. Members see them all; she decides who gets in.
import { storeMembers } from "@/lib/store"
import { groupsOf, groupPeople } from "@/lib/groups"
import { ownerStore } from "../../owner"
import Frame, { hint } from "../../frame"
import { communityTabs } from "../../tabs"
import { saveGroup, removeGroup, answerGroup } from "../actions"
import SaveButton from "@/app/save-button"
import DeleteGroup from "./delete-button"

const field = "mt-1 block w-full border-0 border-b border-[#CFCBC3] bg-transparent px-0 py-2 text-[15px] text-lxink outline-none focus:border-lxink"
const lab = "block text-[11px] uppercase tracking-[.16em] text-[#8a857d]"
const pill = "rounded-full px-4 py-2 text-[13px]"

export default async function Page({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const store = await ownerStore()
  const sp = await searchParams
  const groups = await groupsOf(store.id)
  const people = await groupPeople(groups.map((g) => g.id))
  const names = new Map((await storeMembers(store.id)).map((m) => [m.email.toLowerCase(), m.name]))
  const who = (e: string) => names.get(e) || e
  const editing = sp.edit && sp.edit !== "new" ? groups.find((g) => g.id === sp.edit) : null
  const form = sp.edit === "new" || !!editing
  const waiting = people.filter((p) => p.status === "pending")
  const open = `/store/${store.slug}/community`

  return (
    <Frame kicker="Community" title="Groups" tabs={communityTabs("Groups")}
      action={<span className="flex flex-wrap gap-2"><a href={open} target="_blank" rel="noopener" className="inline-flex rounded-full bg-[#F1EFEC] px-5 py-2.5 text-[13.5px] text-lxink no-underline">Open my community</a><a href="?edit=new" className="inline-flex rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline">+ New group</a></span>}>

      {waiting.length > 0 && <section className="border-t border-[#E3DFD9] pt-6">
        <p className={lab}>Asking to join</p>
        <ul className="m-0 mt-3 list-none p-0">{waiting.map((p) => { const g = groups.find((x) => x.id === p.group_id)!; return (
          <li key={p.group_id + p.email} className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFECE7] py-3.5">
            <span className="text-[15px] text-lxink">{who(p.email)} <span className="text-lxsoft">wants to join {g.name}</span></span>
            <span className="flex gap-2">
              <form action={answerGroup}><input type="hidden" name="group" value={p.group_id} /><input type="hidden" name="email" value={p.email} /><input type="hidden" name="say" value="yes" /><button className={pill + " bg-lxink text-white"}>Let them in</button></form>
              <form action={answerGroup}><input type="hidden" name="group" value={p.group_id} /><input type="hidden" name="email" value={p.email} /><input type="hidden" name="say" value="no" /><button className={pill + " bg-[#F1EFEC] text-lxink"}>Not now</button></form>
            </span>
          </li>) })}</ul>
      </section>}

      {form && <form key={sp.edit} action={saveGroup} className="grid max-w-[640px] gap-6 border-t border-[#E3DFD9] pt-6">
        <input type="hidden" name="id" value={editing?.id ?? ""} />
        <label><span className={lab}>Group name</span><input name="name" required defaultValue={editing?.name ?? ""} placeholder="Prayer circle" className={field} /></label>
        <label><span className={lab}>What it&rsquo;s for (optional)</span><input name="about" defaultValue={editing?.about ?? ""} placeholder="A quiet place to pray for one another." className={field} /></label>
        <fieldset className="m-0 border-0 p-0"><span className={lab}>Who can get in</span>
          <label className="mt-3 flex items-start gap-3 text-[15px] text-lxink"><input type="radio" name="access" value="request" defaultChecked={(editing?.access ?? "request") === "request"} className="mt-1 accent-[#1C1B1A]" /><span>By request<span className="block text-[13px] text-lxsoft">Members see the group and ask to join. You say yes or no.</span></span></label>
          <label className="mt-3 flex items-start gap-3 text-[15px] text-lxink"><input type="radio" name="access" value="open" defaultChecked={editing?.access === "open"} className="mt-1 accent-[#1C1B1A]" /><span>Open<span className="block text-[13px] text-lxsoft">Any member can join with one tap.</span></span></label>
        </fieldset>
        <div className="flex items-center gap-5"><SaveButton>{editing ? "Save group" : "Create group"}</SaveButton><a href="/shop/manage/community/groups" className="text-[13.5px] text-lxsoft no-underline">Cancel</a></div>
      </form>}

      {!groups.length && !form && <p className={hint}>No groups yet. Make one for a smaller circle, like a prayer group or a Bible study. Your members will see it under Community.</p>}
      {groups.length > 0 && <section className="border-t border-[#E3DFD9] pt-6">
        <ul className="m-0 list-none p-0">{groups.map((g) => { const ins = people.filter((p) => p.group_id === g.id && p.status === "in"); return (
          <li key={g.id} className="grid gap-2 border-b border-[#EFECE7] py-5 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="m-0 font-lux text-[24px] text-lxink">{g.name}</p>
              <p className="m-0 mt-1 text-[13.5px] text-lxsoft">{g.access === "open" ? "Open" : "By request"} · {ins.length} {ins.length === 1 ? "person" : "people"} in{ins.length ? `: ${ins.slice(0, 6).map((p) => who(p.email)).join(", ")}${ins.length > 6 ? "…" : ""}` : ""}</p>
            </div>
            <span className="flex flex-wrap gap-2">
              <a href={`${open}?g=${g.id}`} target="_blank" rel="noopener" className={pill + " bg-[#F1EFEC] text-lxink no-underline"}>Open</a>
              <a href={`?edit=${g.id}`} className={pill + " bg-[#F1EFEC] text-lxink no-underline"}>Edit</a>
              <form action={removeGroup}><input type="hidden" name="id" value={g.id} /><DeleteGroup name={g.name} /></form>
            </span>
          </li>) })}</ul>
      </section>}
    </Frame>
  )
}
