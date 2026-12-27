// Booking › Services › Bring your services over: paste the Acuity booking link and her menu comes across.
import { ownerStore } from "../../owner"
import Frame from "../../frame"
import { bookingTabs } from "../../tabs"
import Importer from "./importer"

export const dynamic = "force-dynamic"

export default async function Page() {
  await ownerStore()
  return (
    <Frame kicker="Booking" title="Bring your services over" tabs={bookingTabs("Services")}>
      <Importer />
    </Frame>
  )
}
