// Booking › Clients › Bring your clients over: the client list, and the visit history, from Acuity or another booking tool.
import { ownerStore } from "../../owner"
import Frame from "../../frame"
import { bookingTabs } from "../../tabs"
import Importer from "./importer"

export const dynamic = "force-dynamic"

export default async function Page() {
  await ownerStore()
  return (
    <Frame kicker="Booking" title="Bring your clients over" tabs={bookingTabs("Clients")}>
      <Importer />
    </Frame>
  )
}
