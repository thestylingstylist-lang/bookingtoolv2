import StoreEditor from "@/app/admin/stores/[id]/editor"
import { ownerStore } from "../owner"

export default async function Page() {
  const store = await ownerStore()
  return (
    <div className="px-6 py-8 sm:px-10">
      <h1 className="m-0 mb-8 font-lux text-[38px] font-normal">Settings</h1>
      <StoreEditor id={store.id} owner part="settings" />
    </div>
  )
}
