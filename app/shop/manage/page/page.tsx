import StoreEditor from "@/app/admin/stores/[id]/editor"
import { ownerStore } from "../owner"
import Frame from "../frame"
import { shopTabs } from "../tabs"

export default async function Page() {
  const store = await ownerStore()
  return <Frame kicker="Shop" title="Your page" tabs={shopTabs("Your page")}><StoreEditor id={store.id} owner part="page" /></Frame>
}
