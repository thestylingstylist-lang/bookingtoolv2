import StoreEditor from "@/app/admin/stores/[id]/editor"
import { ownerStore } from "../owner"
import Frame from "../frame"

export default async function Page({ searchParams }: { searchParams: Promise<{ stripe?: string }> }) {
  const store = await ownerStore()
  const s = (await searchParams).stripe
  return (
    <Frame kicker="Your store" title="Settings">
      {s === "connected" && store.stripe_account_id && <p className="m-0 rounded-full bg-[#DDF5B5] px-5 py-3 text-[14px] text-lxink">You&rsquo;re connected. Payments from your store now go straight to your bank.</p>}
      {s === "again" && !store.stripe_account_id && <p className="m-0 rounded-full bg-[#F8D2BE] px-5 py-3 text-[14px] text-lxink">Stripe wasn&rsquo;t connected that time. No problem: tap Connect Stripe to pick up where you left off.</p>}
      <StoreEditor id={store.id} owner part="settings" />
    </Frame>
  )
}
