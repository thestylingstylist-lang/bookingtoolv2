import StoreEditor from "@/app/admin/stores/[id]/editor"
import { ownerStore } from "../owner"
import Frame from "../frame"

export default async function Page() {
  const store = await ownerStore()
  return <Frame kicker="Your store" title="Settings"><StoreEditor id={store.id} owner part="settings" /></Frame>
}
