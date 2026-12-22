// A shop owner's own area: their store's details, products, sessions and payments.
import type { Metadata } from "next"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { OWNER_COOKIE, ownerFromCookie, storeById } from "@/lib/store"
import StoreEditor from "@/app/admin/stores/[id]/editor"
import Overview from "./overview"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: { absolute: "My store · Marvberry Shop" }, robots: { index: false } }

export default async function ManageStore() {
  const owner = ownerFromCookie((await cookies()).get(OWNER_COOKIE)?.value)
  if (!owner) redirect("/shop/login")
  const store = await storeById(owner.st)
  if (!store || (store.owner_email ?? "").toLowerCase() !== owner.e) redirect("/shop/login")
  return (
    <div className="min-h-screen bg-[#F4F3F1] text-[#16151A]">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 pt-6">
        <p className="text-sm font-medium tracking-[0.3em] uppercase">Marvberry Shop</p>
        <form action="/shop/manage/signout" method="post"><button className="text-sm underline">Sign out</button></form>
      </header>
      <Overview store={store} />
      <StoreEditor id={store.id} owner />
    </div>
  )
}
