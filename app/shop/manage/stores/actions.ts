"use server"
// Moving between your stores, and starting another one, under the same sign-in.
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { createAdminClient } from "@/lib/supabase/admin"
import { OWNER_COOKIE, ownerFromCookie, storeById } from "@/lib/store"
import { freeSlug } from "@/lib/my-stores"
import { afterFirstStep } from "@/lib/owner-2fa"

async function me() {
  const owner = ownerFromCookie((await cookies()).get(OWNER_COOKIE)?.value)
  if (!owner) redirect("/shop/login")
  // The Marvberry team opens one store at a time from Team › Stores, not through here.
  if (owner.team || !owner.e) redirect("/shop/manage")
  return owner
}

// Open one of your stores. A store with two-step sign-in still asks for its code.
export async function openStore(id: string) {
  const owner = await me()
  const store = await storeById(id)
  if (!store || (store.owner_email ?? "").toLowerCase() !== owner.e) redirect("/shop/manage/stores")
  const next = await afterFirstStep(store.id, owner.e, true)
  ;(await cookies()).set(...next.cookie)
  redirect(next.to)
}

// Start another business: a new, empty store with its own website and its own plan.
export async function addStore(form: FormData) {
  const owner = await me()
  const name = String(form.get("name") ?? "").trim().slice(0, 80)
  if (!name) redirect("/shop/manage/stores?add=1&e=name")
  const slug = await freeSlug(name)
  const { data, error } = await createAdminClient().from("stores").insert({ name, slug, owner_email: owner.e }).select("id").single()
  if (error || !data) { console.error("[add store]", error); redirect("/shop/manage/stores?add=1&e=save") }
  const next = await afterFirstStep(data.id, owner.e, true)
  ;(await cookies()).set(...next.cookie)
  redirect(next.to)
}
