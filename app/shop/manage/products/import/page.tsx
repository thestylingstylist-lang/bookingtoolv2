// Shop › Products › Bring your products over: from Shopify, Squarespace or Wix, with their photos.
import { ownerStore } from "../../owner"
import Frame from "../../frame"
import { shopTabs } from "../../tabs"
import Importer from "./importer"

export default async function Page() {
  await ownerStore()
  return (
    <Frame kicker="Shop" title="Bring your products over" tabs={shopTabs("Products")}>
      <Importer />
    </Frame>
  )
}
