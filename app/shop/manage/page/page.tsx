import StoreEditor from "@/app/admin/stores/[id]/editor"
import { ownerStore } from "../owner"
import Frame from "../frame"

export default async function Page() {
  const store = await ownerStore()
  return (
    <Frame kicker="Your store" title="Design" action={<span className="flex gap-2"><a href="/shop/manage/page/studio" className="inline-flex rounded-full border border-lxink px-5 py-2.5 text-[13.5px] text-lxink no-underline">Open Design Studio</a><a href={`/store/${store.slug}`} target="_blank" className="inline-flex rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline">See my store</a></span>}>
      <StoreEditor id={store.id} owner part="page" />
    </Frame>
  )
}
