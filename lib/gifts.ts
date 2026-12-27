import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"

// A store given as a gift: the team builds it, sends the link, and the owner claims it with free months.
export type Gift = { id: string; store_id: string; email: string; to_name: string | null; from_name: string | null; message: string | null; months: number; opened_at: string | null; claimed_at: string | null; free_until: string | null; created_at: string }

export async function giftById(id: string): Promise<Gift | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null
  try { return ((await createAdminClient().from("store_gifts").select("*").eq("id", id).maybeSingle()).data as Gift | null) ?? null } catch { return null }
}
export async function giftsOf(storeId: string): Promise<Gift[]> {
  try { return ((await createAdminClient().from("store_gifts").select("*").eq("store_id", storeId).order("created_at", { ascending: false })).data as Gift[] | null) ?? [] } catch { return [] }
}
// Free time still left from a claimed gift, for the plan's first payment date.
export async function giftFreeUntil(storeId: string): Promise<Date | null> {
  const g = (await giftsOf(storeId)).filter((x) => x.free_until && Date.parse(x.free_until) > Date.now()).sort((a, b) => Date.parse(b.free_until!) - Date.parse(a.free_until!))[0]
  return g ? new Date(g.free_until!) : null
}
