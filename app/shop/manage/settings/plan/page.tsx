import { ownerStore } from "../../owner"
import Frame from "../../frame"
import PlanPay from "./pay"

export default async function Page() {
  await ownerStore()
  return (
    <Frame kicker="Settings" title="Your Marvberry plan">
      <PlanPay stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""} />
    </Frame>
  )
}
