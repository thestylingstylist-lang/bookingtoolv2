// Community › Settings: how her community looks and runs, and going live.
import { community } from "@/lib/community"
import { storeProducts, usd, liveNow } from "@/lib/store"
import { ownerStore } from "../../owner"
import Frame from "../../frame"
import { communityTabs } from "../../tabs"
import { saveCommunitySettings, setLive } from "../actions"
import SaveButton from "@/app/save-button"

const row = "flex flex-wrap items-center justify-between gap-4 border-b border-[#E3DFD9] py-5 last:border-0"
const T = ({ a, b }: { a: string; b: string }) => <span><span className="block text-[15px] text-lxink">{a}</span><span className="text-[13px] text-lxsoft">{b}</span></span>
const head = "m-0 mb-1 text-[11px] uppercase tracking-[.2em] text-[#8a857d]"
const inp = "w-[260px] max-w-full border-0 border-b border-[#CFCBC3] bg-transparent px-0 py-1.5 text-right text-[15px] text-lxink outline-none focus:border-lxink"

export default async function Page() {
  const store = await ownerStore()
  const c = community(store.community, store.name)
  const club = (await storeProducts(store.id, true)).find((p) => p.kind === "membership")
  const live = liveNow(store)
  return (
    <Frame kicker="Community" title="Settings" tabs={communityTabs("Settings")}>
      <form action={saveCommunitySettings} className="grid gap-14 xl:grid-cols-2">
        <div>
          <p className={head}>Your community</p>
          <div className="border-y border-[#E3DFD9]">
            <div className={row}><T a="Name" b="What members see at the top" /><input name="name" defaultValue={c.name === "The Circle" && !store.community?.name ? "" : c.name} placeholder="The Circle" className={inp} /></div>
            <div className={row}><T a="Welcome line" b="The first thing members read" /><input name="welcome" defaultValue={c.welcome} placeholder="You belong here. Come as you are." className={inp + " font-lux italic"} /></div>
            <div className={row}><T a="Cover photo" b="Shown on the Join page" /><span className="flex items-center gap-3">{c.cover && <img src={c.cover} alt="" className="h-12 w-10 rounded-[8px] object-cover" />}<label className="cursor-pointer rounded-full bg-[#F1EFEC] px-4 py-2 text-[13px] text-lxink">{c.cover ? "Replace photo" : "Add a photo"}<input type="file" name="cover_file" accept="image/*" className="sr-only" /></label></span></div>
          </div>
          <p className={head + " mt-10"}>Membership</p>
          <div className="border-y border-[#E3DFD9]">
            <div className={row}><T a="Price" b="Change it under Shop › Products" /><a href="/shop/manage/products" className="text-[15px] text-lxink no-underline">{club ? `${club.access === "free" ? "Free" : club.access === "donation" ? "By donation" : usd(club.price_cents) + " a month"}` : "No membership yet"}</a></div>
            <div className={row}><T a="A little extra each month" b="Lets members add any amount on top of their membership" /><input type="checkbox" name="allow_gift" defaultChecked={!!store.allow_gift} className="h-5 w-5 accent-[#1F1E1C]" /></div>
          </div>
        </div>
        <div>
          <p className={head}>Who can post</p>
          <div className="border-y border-[#E3DFD9]">
            <div className={row}><T a="Posting" b="Who can share in the community" /><span className="flex gap-4 text-[14px] text-lxink"><label className="flex items-center gap-2"><input type="radio" name="who_can_post" value="owner" defaultChecked={(store.who_can_post ?? "owner") !== "everyone"} />Only me and hosts</label><label className="flex items-center gap-2"><input type="radio" name="who_can_post" value="everyone" defaultChecked={store.who_can_post === "everyone"} />All members</label></span></div>
            <div className={row}><T a="Comments" b="Members can comment on posts" /><input type="checkbox" name="comments" defaultChecked={c.comments} className="h-5 w-5 accent-[#1F1E1C]" /></div>
            <div className={row}><T a="Hosts" b="Give a member the Host role under Members" /><a href="/shop/manage/community" className="text-[14px] text-lxsoft no-underline">Members &rarr;</a></div>
          </div>
          <p className={head + " mt-10"}>Live</p>
          <div className="border-y border-[#E3DFD9]">
            <div className={row}><T a="Your Zoom link" b="Used when you go live" /><input name="live_url" defaultValue={store.live_url ?? ""} placeholder="https://zoom.us/j/…" className={inp} /></div>
          </div>
          <div className="mt-8"><SaveButton className="bg-lxink px-8 py-3.5 text-[13.5px] text-white">Save settings</SaveButton></div>
        </div>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-[#E3DFD9] py-5">
        <T a={live ? "You're live now" : "Go live"} b={live ? "Members see \u201cLive now \u00b7 Join\u201d in the community. It turns off by itself after 6 hours." : store.live_url ? "Members see \u201cLive now \u00b7 Join\u201d in the community" : "Add your Zoom link above first"} />
        <form action={setLive.bind(null, !live)}><button disabled={!store.live_url} className={"px-7 py-3 text-[13.5px] disabled:opacity-40 " + (live ? "bg-[#F1EFEC] text-lxink" : "bg-lxink text-white")}>{live ? "End live" : "Go live"}</button></form>
      </div>
    </Frame>
  )
}
