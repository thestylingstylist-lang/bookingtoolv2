// The shop owner's back office: Marvberry's layout, menu on the left, pages filling the screen.
import type { Metadata } from "next"
import { ownerStore } from "./owner"
import ShopShell from "./shell"
import "@/app/suite-fonts"
import { storeParts } from "@/lib/store"
import { storesFor } from "@/lib/my-stores"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: { absolute: "My store · Marvberry Shop" }, robots: { index: false } }

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const store = await ownerStore()
  // Every store under this sign-in email, so the menu can offer a switch between them.
  const stores = store.owner_email ? (await storesFor(store.owner_email)).length : 0
  return <ShopShell name={store.name} slug={store.slug} logo={store.logo_url} parts={storeParts(store.page)} stores={stores}>{children}</ShopShell>
}
