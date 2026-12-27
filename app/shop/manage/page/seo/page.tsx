// Design › SEO: how her store shows up on Google, in AI answers, and when her link is shared.
// She fills in plain facts; Marvberry turns them into what search engines read. Customers never see the code.
import { ownerStore } from "../../owner"
import Frame, { hint } from "../../frame"
import { designTabs } from "../../tabs"
import SaveButton from "@/app/save-button"
import { KINDS, seoOf, seoTitle, seoChecks } from "@/lib/seo"
import { saveSeo } from "./actions"

const field = "mt-1 block w-full border-0 border-b border-[#CFCBC3] bg-transparent px-0 py-2 text-[15px] text-lxink outline-none focus:border-lxink"
const lab = "block text-[11px] uppercase tracking-[.16em] text-[#8a857d]"
const help = "mt-1 block text-[12.5px] leading-snug text-lxsoft"
const sec = "grid gap-6 border-t border-[#E3DFD9] pt-7"
const h2 = "m-0 font-lux text-[26px] text-lxink"

export default async function Page({ searchParams }: { searchParams: Promise<{ saved?: string; e?: string }> }) {
  const store = await ownerStore()
  const sp = await searchParams
  const s = seoOf(store.seo)
  const title = seoTitle(store.name, s)
  const desc = s.description || store.intro || store.hero_subtitle || `${store.name}.`
  const link = `www.marvberry.com › store › ${store.slug}`
  const pic = s.share || store.banner_url || store.hero_front_url || store.logo_url
  const checks = seoChecks(store.name, s)
  const done = checks.filter((c) => c.ok).length

  return (
    <Frame kicker="Your store" title="SEO" tabs={designTabs("SEO")}>
      <form action={saveSeo} className="grid max-w-[860px] gap-12">
        {sp.saved && <p className="m-0 text-[14px] text-[#3D6B2F]">Saved. Google picks up changes the next time it visits, usually within a few days.</p>}
        {sp.e && <p className="m-0 text-[14px] text-[#A6452F]">That didn&rsquo;t save. Try once more; if it keeps happening, tell us.</p>}

        <section className="grid gap-6 md:grid-cols-[1fr_280px]">
          <div>
            <h2 className={h2}>Get found</h2>
            <p className={hint + " mt-2"}>Fill in what you can. Each one helps people nearby, and AI tools like ChatGPT and Google, find you and trust you.</p>
            <ul className="m-0 mt-4 grid list-none gap-2 p-0">{checks.map((c) => <li key={c.text} className="flex items-start gap-3 text-[14px] text-lxink"><span className={"mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] " + (c.ok ? "bg-lxink text-white" : "border border-[#CFCBC3] text-transparent")}>✓</span>{c.text}</li>)}</ul>
          </div>
          <div className="self-start rounded-[18px] bg-[#F1EFEC] p-5 text-center"><p className="m-0 font-lux text-[54px] leading-none text-lxink">{done}<span className="text-[26px] text-lxsoft">/{checks.length}</span></p><p className="m-0 mt-2 text-[13px] text-lxsoft">done</p></div>
        </section>

        <section className={sec}>
          <h2 className={h2}>On Google</h2>
          <div className="rounded-[14px] border border-[#E3DFD9] bg-white p-5" aria-label="How your store looks in Google">
            <p className="m-0 text-[12.5px] text-[#4D5156]">{link}</p>
            <p className="m-0 mt-1 text-[20px] leading-snug text-[#1A0DAB]">{title}</p>
            <p className="m-0 mt-1 text-[14px] leading-snug text-[#4D5156]">{desc.slice(0, 160)}</p>
          </div>
          <label><span className={lab}>Search title</span><input name="title" maxLength={70} defaultValue={s.title ?? ""} placeholder={s.city ? `${store.name} | ${s.city}` : `${store.name} | Your city`} className={field} /><span className={help}>What shows in blue on Google. Put your town or city in it, like &ldquo;{store.name} | Nassau&rdquo;. Under 60 letters is best.</span></label>
          <label><span className={lab}>Search description</span><textarea name="description" rows={2} maxLength={170} defaultValue={s.description ?? ""} placeholder="Lash extensions and brows in Nassau. Book online in a minute." className={field + " resize-none"} /><span className={help}>One or two sentences under your title: what you do, where, and why people book. About 150 letters.</span></label>
        </section>

        <section className={sec}>
          <h2 className={h2}>Your icon and your link picture</h2>
          <div className="grid gap-8 md:grid-cols-2">
            <div>
              <span className={lab}>Site icon (favicon)</span>
              <div className="mt-3 flex items-center gap-4"><span className="grid h-14 w-14 place-items-center overflow-hidden rounded-[12px] border border-[#E3DFD9] bg-white">{s.icon || store.logo_url ? <img src={s.icon || store.logo_url!} alt="" className="h-9 w-9 object-contain" /> : <span className="font-lux text-[22px]">{store.name[0]}</span>}</span><input type="file" name="icon_file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="text-[13px]" /></div>
              <span className={help}>The little square in the browser tab. A square picture of your logo or initial, at least 512 by 512.{s.icon ? "" : " Until you add one, your logo is used."}</span>
              {s.icon && <label className="mt-2 flex items-center gap-2 text-[13px] text-lxsoft"><input type="checkbox" name="icon_clear" /> Remove it</label>}
            </div>
            <div>
              <span className={lab}>Link picture</span>
              <div className="mt-3 overflow-hidden rounded-[12px] border border-[#E3DFD9] bg-white">{pic ? <img src={pic} alt="" className="aspect-[1.91/1] w-full object-cover" /> : <div className="grid aspect-[1.91/1] place-items-center text-[13px] text-lxsoft">No picture yet</div>}<p className="m-0 px-3 py-2 text-[13px] text-lxink">{store.name} on Marvberry</p></div>
              <input type="file" name="share_file" accept="image/png,image/jpeg,image/webp" className="mt-3 text-[13px]" />
              <span className={help}>What shows when your link is sent in a text, WhatsApp or Instagram. Wide, 1200 by 630 is best.</span>
              {s.share && <label className="mt-2 flex items-center gap-2 text-[13px] text-lxsoft"><input type="checkbox" name="share_clear" /> Use my store photo instead</label>}
            </div>
          </div>
        </section>

        <section className={sec}>
          <h2 className={h2}>Be found nearby</h2>
          <p className={hint + " -mt-2"}>This is how &ldquo;near me&rdquo; searches and Google Maps find you. It&rsquo;s tucked behind your page, so your design doesn&rsquo;t change.</p>
          <label><span className={lab}>What kind of business</span><select name="kind" defaultValue={s.kind ?? "LocalBusiness"} className={field}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <div className="grid gap-6 md:grid-cols-2">
            <label><span className={lab}>Street address</span><input name="street" defaultValue={s.street ?? ""} className={field} /><span className={help}>Leave it empty if you work from home or travel to clients. Your city is enough.</span></label>
            <label><span className={lab}>Town or city</span><input name="city" defaultValue={s.city ?? ""} className={field} /></label>
            <label><span className={lab}>State or island</span><input name="region" defaultValue={s.region ?? ""} className={field} /></label>
            <div className="grid grid-cols-2 gap-6"><label><span className={lab}>ZIP</span><input name="zip" defaultValue={s.zip ?? ""} className={field} /></label><label><span className={lab}>Country</span><input name="country" maxLength={2} defaultValue={s.country ?? "US"} className={field + " uppercase"} /></label></div>
            <label><span className={lab}>Phone</span><input name="phone" type="tel" defaultValue={s.phone ?? ""} className={field} /></label>
            <label><span className={lab}>Areas you serve</span><input name="area" defaultValue={s.area ?? ""} placeholder="Nassau, Paradise Island" className={field} /></label>
          </div>
          <label><span className={lab}>Opening hours</span><textarea name="hours" rows={3} defaultValue={s.hours ?? ""} placeholder={"Mo-Fr 09:00-18:00\nSa 10:00-16:00"} className={field + " resize-none"} /><span className={help}>One line per set of days, like &ldquo;Mo-Fr 09:00-18:00&rdquo;. Days: Mo Tu We Th Fr Sa Su.</span></label>
        </section>

        <section className={sec}>
          <h2 className={h2}>Be trusted by AI</h2>
          <p className={hint + " -mt-2"}>When someone asks ChatGPT or Google for &ldquo;the best lash studio in Nassau&rdquo;, AI looks for a clear story, a real person behind it, and the same business on other sites. Your services and products are added for you.</p>
          <label><span className={lab}>Your story</span><textarea name="about" rows={4} defaultValue={s.about ?? ""} placeholder="Who you are, what you do, who it's for, and what makes you different. Three or four sentences." className={field + " resize-none"} /></label>
          <div className="grid gap-6 md:grid-cols-2">
            <label><span className={lab}>Owner&rsquo;s name</span><input name="founder" defaultValue={s.founder ?? ""} className={field} /></label>
            <label><span className={lab}>Year you started</span><input name="since" inputMode="numeric" maxLength={4} defaultValue={s.since ?? ""} placeholder="2019" className={field} /></label>
            <label><span className={lab}>Instagram</span><input name="instagram" defaultValue={s.instagram ?? ""} placeholder="instagram.com/yourname" className={field} /></label>
            <label><span className={lab}>Facebook</span><input name="facebook" defaultValue={s.facebook ?? ""} placeholder="facebook.com/yourpage" className={field} /></label>
            <label><span className={lab}>TikTok</span><input name="tiktok" defaultValue={s.tiktok ?? ""} placeholder="tiktok.com/@yourname" className={field} /></label>
            <label><span className={lab}>YouTube</span><input name="youtube" defaultValue={s.youtube ?? ""} placeholder="youtube.com/@yourname" className={field} /></label>
          </div>
        </section>

        <section className={sec}>
          <h2 className={h2}>Google Business Profile</h2>
          <p className={hint + " -mt-2"}>This is what puts you on Google Maps, with your reviews, hours and a &ldquo;Book&rdquo; button. It&rsquo;s free, and it&rsquo;s the biggest thing for being found nearby. Set it up, add your Marvberry store link as your website, then paste your profile link here.</p>
          <a href="https://business.google.com/create" target="_blank" rel="noopener" className="w-fit rounded-full bg-[#F1EFEC] px-5 py-2.5 text-[13.5px] text-lxink no-underline">Set up my Google Business Profile</a>
          <label><span className={lab}>Your profile link</span><input name="gbp" defaultValue={s.gbp ?? ""} placeholder="maps.app.goo.gl/…" className={field} /></label>
        </section>

        <div className="border-t border-[#E3DFD9] pt-6"><SaveButton>Save</SaveButton></div>
      </form>
    </Frame>
  )
}
