"use server"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { isAdminEmail } from "@/lib/admin"

const S = (f: FormData, k: string, n = 200) => String(f.get(k) ?? "").trim().slice(0, n)

// Team: make (or update) the gift for this store.
export async function saveGift(storeId: string, giftId: string | null, form: FormData) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) redirect("/team")
  const email = S(form, "email").toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect(`/admin/stores/${storeId}/gift?e=email`)
  const row = { store_id: storeId, email, to_name: S(form, "to_name", 60) || null, from_name: S(form, "from_name", 60) || null, message: S(form, "message", 3000) || null, months: Math.max(1, Math.min(12, parseInt(S(form, "months")) || 1)) }
  const db = createAdminClient()
  const { error } = giftId ? await db.from("store_gifts").update(row).eq("id", giftId).eq("store_id", storeId) : await db.from("store_gifts").insert(row)
  if (error) redirect(`/admin/stores/${storeId}/gift?e=sql`)
  revalidatePath(`/admin/stores/${storeId}/gift`)
  redirect(`/admin/stores/${storeId}/gift?e=saved`)
}
