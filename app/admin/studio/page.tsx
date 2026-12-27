// Team › Design: the template gallery owners pick from. Make new templates, edit them in the studio,
// and put them in the gallery or take them out. The five built-in ones are copied before editing.
import { redirect } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/admin"
import { BUILT_IN, savedTemplates, forStore, KINDS, type Template } from "@/lib/templates"
import StudioView from "@/app/studio/page-view"
import { newTemplate, setTemplate } from "./actions"

export const dynamic = "force-dynamic"
const NAME = "Maison Ivy Studio"
const SVCS = [{ id: "s1", name: "Signature facial", category: "Skin", time: "1 hr", price: "$120" }, { id: "s2", name: "Classic lash set", category: "Lashes", time: "1 hr 30 min", price: "$140" }, { id: "s3", name: "Brow lamination", category: "Brows", time: "45 min", price: "$75" }]
const btn = "rounded-full border border-[#D9D4CC] bg-white px-4 py-2 text-[12.5px] text-[#16151A] no-underline"
const dark = "rounded-full bg-[#16151A] px-4 py-2 text-[12.5px] text-white no-underline"

function Card({ t, built, by }: { t: Template; built?: boolean; by?: Template }) {
  const kind = KINDS.find(([k]) => k === t.kind)?.[1] ?? t.kind
  return (
    <div className="overflow-hidden rounded-[20px] border border-[#DDD8D1] bg-white">
      <div className="relative h-[220px] overflow-hidden border-b border-[#ECE8E2] bg-[#F3EFE8]" aria-hidden>
        <div style={{ width: 1280, transform: "scale(.28)", transformOrigin: "top left", pointerEvents: "none" }}>
          <StudioView studio={{ ...forStore(t.studio, NAME), motion: "none" }} slug="maison-ivy" name={NAME} logo={null} products={[]} services={SVCS} parts={["booking", "shop", "members"]} />
        </div>
        <span className={"absolute left-3 top-3 rounded-full px-3 py-1 text-[11.5px] " + (built ? "bg-white text-[#16151A]" : t.published ? "bg-[#DDF5B5] text-[#16151A]" : "bg-[#F8D2BE] text-[#16151A]")}>{built ? (by ? (by.published ? "Owners see your upgrade" : "Upgrade in progress") : "Built in") : t.published ? "In the gallery" : "Hidden"}</span>
      </div>
      <div className="grid gap-3 px-5 py-4">
        <div><b className="block font-lux text-[22px] font-normal">{t.name}</b><span className="text-[12.5px] text-[#16151A]/60">{kind} · {t.studio.sections.length} sections</span></div>
        <div className="flex flex-wrap gap-2">
          {built ? (
            <>
              {by ? <a href={`/design-lab/${by.id}`} className={dark}>Edit your version</a>
                : <form action={setTemplate}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="do" value="upgrade" /><button className={dark}>Upgrade this one</button></form>}
              <form action={setTemplate}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="do" value="copy" /><button className={btn}>Copy as new</button></form>
            </>
          ) : <>
            <a href={`/design-lab/${t.id}`} className={dark}>Edit</a>
            <form action={setTemplate}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="do" value={t.published ? "hide" : "show"} /><button className={btn}>{t.published ? "Take out of gallery" : "Put in gallery"}</button></form>
            <form action={setTemplate}><input type="hidden" name="id" value={t.id} /><input type="hidden" name="do" value="copy" /><button className={btn}>Copy</button></form>
            <details className="w-full"><summary className="cursor-pointer text-[12.5px] text-[#16151A]/60">Rename or delete</summary>
              <form action={setTemplate} className="mt-2 flex flex-wrap items-center gap-2"><input type="hidden" name="id" value={t.id} /><input type="hidden" name="do" value="rename" />
                <input name="name" defaultValue={t.name} className="rounded-full border border-[#D9D4CC] px-3 py-1.5 text-[13px]" />
                <select name="kind" defaultValue={t.kind} className="rounded-full border border-[#D9D4CC] px-3 py-1.5 text-[13px]">{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                <button className={btn}>Save</button></form>
              <form action={setTemplate} className="mt-2 flex flex-wrap items-center gap-2"><input type="hidden" name="id" value={t.id} /><input type="hidden" name="do" value="replace" />
                <span className="text-[12.5px] text-[#16151A]/60">Takes the place of</span>
                <select name="replaces" defaultValue={t.replaces ?? ""} className="rounded-full border border-[#D9D4CC] px-3 py-1.5 text-[13px]"><option value="">Nothing, it&rsquo;s a new one</option>{BUILT_IN.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select>
                <button className={btn}>Save</button></form>
              <form action={setTemplate} className="mt-2"><input type="hidden" name="id" value={t.id} /><input type="hidden" name="do" value="delete" /><button className="text-[12.5px] text-[#A6452F]">Delete this template</button></form>
            </details>
          </>}
        </div>
      </div>
    </div>
  )
}

export default async function TeamStudio({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) redirect("/team")
  const sp = await searchParams
  const saved = await savedTemplates(true)
  return (
    <div className="mx-auto max-w-[1280px] px-6 py-10">
      <p className="m-0 text-[12px] uppercase tracking-[.18em] text-[#16151A]/55">Team</p>
      <h1 className="m-0 mt-1 font-lux text-[44px] font-normal">Design Studio</h1>
      <p className="m-0 mt-2 max-w-[680px] text-[15px] text-[#16151A]/70">Make the templates owners pick from. New templates start hidden. Edit them in the studio, then put them in the gallery when they&rsquo;re ready. Owners see them on their Design page, sorted by kind of business.</p>
      {sp.e && <p className="mt-3 text-[14px] text-[#A6452F]">{sp.e === "sql" ? "Run the templates upgrade SQL in Supabase first, then try again." : "That didn\u2019t work. Try once more."}</p>}

      <form action={newTemplate} className="mt-8 flex flex-wrap items-end gap-3 rounded-[20px] border border-[#DDD8D1] bg-white p-5">
        <label className="grid gap-1 text-[12px] text-[#16151A]/60">Name<input name="name" required placeholder="The Atelier" className="rounded-full border border-[#D9D4CC] px-4 py-2 text-[14px] text-[#16151A]" /></label>
        <label className="grid gap-1 text-[12px] text-[#16151A]/60">For<select name="kind" className="rounded-full border border-[#D9D4CC] px-4 py-2 text-[14px] text-[#16151A]">{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label className="grid gap-1 text-[12px] text-[#16151A]/60">Start from<select name="from" className="rounded-full border border-[#D9D4CC] px-4 py-2 text-[14px] text-[#16151A]"><option value="">A simple page</option>{[...BUILT_IN, ...saved].map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        <button className={dark + " py-2.5"}>+ New template</button>
      </form>

      <h2 className="m-0 mt-12 font-lux text-[28px] font-normal">Your templates</h2>
      {saved.length ? <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{saved.map((t) => <Card key={t.id} t={t} />)}</div> : <p className="mt-2 text-[14px] text-[#16151A]/60">None yet. Make one above, or copy a built-in one below.</p>}

      <h2 className="m-0 mt-12 font-lux text-[28px] font-normal">Built in</h2>
      <p className="m-0 mt-1 text-[14px] text-[#16151A]/60">Always in the gallery. Copy one to make your own version.</p>
      <div className="mt-4 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{BUILT_IN.map((t) => <Card key={t.id} t={t} built by={saved.find((x) => x.replaces === t.id)} />)}</div>
    </div>
  )
}
