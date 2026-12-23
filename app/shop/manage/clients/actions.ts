"use server"

import { revalidatePath } from "next/cache"
import { createAdminClient } from "@/lib/supabase/admin"
import { ownerStore } from "../owner"

// Her booking clients: the people she meets with, kept apart from shop customers and community members.
export async function saveClient(id: string | null, form: FormData) {
  const store = await ownerStore()
  const t = (k: string, n: number) => String(form.get(k) ?? "").trim().slice(0, n) || null
  const row = { store_id: store.id, name: t("name", 80), email: t("email", 120)?.toLowerCase() ?? null, phone: t("phone", 40), notes: t("notes", 2000) }
  if (!row.name) return
  const db = createAdminClient()
  if (id) await db.from("store_clients").update(row).eq("id", id).eq("store_id", store.id)
  else await db.from("store_clients").insert(row)
  revalidatePath("/shop/manage/clients")
}

export async function deleteClient(id: string) {
  const store = await ownerStore()
  await createAdminClient().from("store_clients").delete().eq("id", id).eq("store_id", store.id)
  revalidatePath("/shop/manage/clients")
}
