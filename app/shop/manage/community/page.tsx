import Community from "../community"
import { ownerStore } from "../owner"
import Frame, { panel, hint } from "../frame"
import { communityTabs } from "../tabs"

export default async function Page() {
  const store = await ownerStore()
  return (
    <Frame kicker="Community" title="Members" tabs={communityTabs("Members", store.slug)}>
      {store.stripe_account_id ? <Community store={store} /> : <div className={panel}><p className={hint}>Connect your payments in <a href="/shop/manage/settings" className="text-lxink">Settings</a>, and your members show up here with their roles and tags.</p></div>}
    </Frame>
  )
}
