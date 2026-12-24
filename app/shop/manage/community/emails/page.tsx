// Community › Communication: the emails her members get from the community, each one automatic.
import { community, EMAIL_INFO } from "@/lib/community"
import { ownerStore } from "../../owner"
import Frame, { flat, hint } from "../../frame"
import { communityTabs } from "../../tabs"
import { saveCommunityEmail } from "../actions"
import SaveButton from "@/app/save-button"

const field = "mt-1 block w-full border-0 border-b border-[#CFCBC3] bg-transparent px-0 py-2 text-[15px] text-lxink outline-none focus:border-lxink"

export default async function Page() {
  const store = await ownerStore()
  const c = community(store.community, store.name)
  return (
    <Frame kicker="Community" title="Communication" tabs={communityTabs("Communication")}>
      <p className={hint}>The emails your members get from the community. Each one goes out by itself. Open one to change the words.</p>
      <div className={flat}>
        {EMAIL_INFO.map(({ key, name, when }) => {
          const e = c.emails[key]
          return (
            <details key={key} className="group border-b border-[#E3DFD9] py-5 last:border-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6">
                <span className="max-w-[680px]"><span className="block text-[15px] text-lxink">{name}</span><span className="text-[13px] text-lxsoft">{when}</span><span className="mt-2 block truncate font-lux text-[17px] italic text-lxink/80">&ldquo;{e.text.split("\n")[0]}&rdquo;</span></span>
                <span className="flex items-center gap-4"><em className={"rounded-full px-3 py-1 text-[12px] not-italic text-lxink " + (e.on ? "bg-[#DDF5B5]" : "bg-[#ECE9E4]")}>{e.on ? "On" : "Off"}</em><span className="rounded-full bg-[#F1EFEC] px-4 py-2 text-[13px] text-lxink group-open:hidden">Edit</span></span>
              </summary>
              <form action={saveCommunityEmail.bind(null, key)} className="mt-5 grid max-w-[720px] gap-5">
                <label className="flex items-center gap-2 text-[14px] text-lxink"><input type="checkbox" name="on" defaultChecked={e.on} />Send this email</label>
                <label className="text-[11px] uppercase tracking-[.16em] text-[#8a857d]">Subject<input name="subject" defaultValue={e.subject} className={field} /></label>
                <label className="text-[11px] uppercase tracking-[.16em] text-[#8a857d]">Message<textarea name="text" rows={5} defaultValue={e.text} className={field + " font-lux text-[18px] leading-snug"} /></label>
                <p className={hint}>{"{first}"} becomes their first name, {"{community}"} your community&rsquo;s name{key === "reminder" ? ", {event} the event and {when} its time" : ""}.</p>
                <div><SaveButton className="bg-lxink px-6 py-3 text-[13.5px] text-white">Save</SaveButton></div>
              </form>
            </details>
          )
        })}
      </div>
    </Frame>
  )
}
