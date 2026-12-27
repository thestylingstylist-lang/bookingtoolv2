import StoreEditor from "@/app/admin/stores/[id]/editor"
import StudioView from "@/app/studio/page-view"
import { services as bookable, mins } from "@/lib/booking"
import { usd, storeParts } from "@/lib/store"
import { savedTemplates, withUpgrades, forStore, fits, KINDS } from "@/lib/templates"
import { ownerStore } from "../owner"
import Frame from "../frame"
import { designTabs } from "../tabs"

export default async function Page() {
  const store = await ownerStore()
  const svcs = (await bookable(store.id)).map((s) => ({ id: s.id, name: s.name, category: s.category, time: mins(s.minutes), price: usd(s.price_cents), desc: s.description, photo: s.image_url }))
  // Only templates that fit her account: booking-only owners never see shop pages, and so on.
  const parts = storeParts(store.page)
  const saved = await savedTemplates()
  const templates = [...saved, ...withUpgrades(saved)].filter((t) => fits(t.studio, parts))
  const kinds = KINDS.filter(([k]) => templates.some((t) => t.kind === k))
  return (
    <Frame kicker="Your store" title="Design" tabs={designTabs("Design")} action={<span className="flex gap-2"><a href="/shop/manage/page/studio" className="inline-flex rounded-full border border-lxink px-5 py-2.5 text-[13.5px] text-lxink no-underline">Open Design Studio</a><a href={`/store/${store.slug}`} target="_blank" className="inline-flex rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline">See my store</a></span>}>
      {/* Templates first: pick a look, and it opens in the Design Studio ready to make your own. */}
      <section className="mb-8">
        <p className="m-0 text-[12px] uppercase tracking-[.18em] text-lxsoft">Start from a template</p>
        <p className="m-0 mt-1 max-w-[620px] text-[14px] text-lxsoft">Pick one and it opens in the Design Studio with your name on it. Add your photos and words, then save. Your store doesn&rsquo;t change until you do.</p>
        {kinds.map(([k, label]) => (
          <div key={k} className="mt-6">
            <p className="m-0 mb-3 text-[13px] text-lxink">{label}</p>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {templates.filter((t) => t.kind === k).map((t) => (
                <div key={t.id} className="group relative overflow-hidden rounded-[20px] border border-[#DDD8D1] bg-white">
                  <a href={`/shop/manage/page/preview/${t.id}`} className="absolute inset-0 z-10" aria-label={`Preview ${t.name}`} />
                  <div className="relative h-[230px] overflow-hidden border-b border-[#ECE8E2] bg-[#F3EFE8]" aria-hidden>
                    <div style={{ width: 1280, transform: "scale(.28)", transformOrigin: "top left", pointerEvents: "none" }}>
                      <StudioView studio={{ ...forStore(t.studio, store.name), motion: "none" }} slug={store.slug} name={store.name} logo={store.logo_url} products={[]} services={svcs} parts={parts} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-3 px-5 py-4">
                    <span><b className="block font-lux text-[22px] font-normal text-lxink">{t.name}</b><span className="text-[12.5px] text-lxsoft">{t.studio.vibe[0].toUpperCase() + t.studio.vibe.slice(1)} · {t.studio.sections.length} sections</span></span>
                    <span className="relative z-20 flex gap-2">
                      <a href={`/shop/manage/page/preview/${t.id}`} className="rounded-full border border-[#D9D4CC] px-4 py-2 text-[12.5px] text-lxink no-underline">Preview</a>
                      <a href={`/shop/manage/page/studio?t=${t.id}`} className="rounded-full bg-lxink px-4 py-2 text-[12.5px] text-white no-underline">Use this</a>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>
      <StoreEditor id={store.id} owner part="page" />
    </Frame>
  )
}
