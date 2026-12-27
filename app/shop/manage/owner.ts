import "server-only"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { OWNER_COOKIE, ownerFromCookie, storeById, type Store } from "@/lib/store"

// The signed-in shop owner's store, or off to the sign-in page.
export async function ownerStore(): Promise<Store> {
  const owner = ownerFromCookie((await cookies()).get(OWNER_COOKIE)?.value)
  if (!owner) redirect("/shop/login")
  const store = await storeById(owner.st)
  if (!store || (!owner.team && (store.owner_email ?? "").toLowerCase() !== owner.e)) redirect("/shop/login")
  return store
}
