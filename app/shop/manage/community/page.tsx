import Community from "../community"
import { ownerStore } from "../owner"

export default async function Page() {
  const store = await ownerStore()
  return (
    <div className="px-6 py-8 sm:px-10">
      <h1 className="m-0 mb-8 font-lux text-[38px] font-normal">Community</h1>
      <Community store={store} />
      {!store.stripe_account_id && <p className="text-sm text-lxsoft">Connect Stripe in <a href="/shop/manage/settings" className="text-lxink">Settings</a> and your members show up here.</p>}
    </div>
  )
}
