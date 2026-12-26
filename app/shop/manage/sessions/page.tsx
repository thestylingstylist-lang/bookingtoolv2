import StoreEditor from "@/app/admin/stores/[id]/editor"
import { ownerStore } from "../owner"
import Frame from "../frame"
import { communityTabs } from "../tabs"

export default async function Page() {
  const store = await ownerStore()
  return <Frame kicker="Booking" title="Live sessions" tabs={communityTabs("Events")}><StoreEditor id={store.id} owner part="sessions" /></Frame>
}
