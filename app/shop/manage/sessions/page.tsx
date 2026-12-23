import StoreEditor from "@/app/admin/stores/[id]/editor"
import { ownerStore } from "../owner"
import Frame from "../frame"
import { bookingTabs } from "../tabs"

export default async function Page() {
  const store = await ownerStore()
  return <Frame kicker="Booking" title="Live sessions" tabs={bookingTabs("Live sessions")}><StoreEditor id={store.id} owner part="sessions" /></Frame>
}
