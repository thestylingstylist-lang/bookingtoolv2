// Community groups. Every member sees the list; an open group lets anyone in, a request group waits for the owner's yes.
import "server-only"
import { createAdminClient } from "@/lib/supabase/admin"

export type Group = { id: string; name: string; about: string | null; access: "open" | "request"; position: number }
export type GroupStatus = "in" | "pending" | null
const db = () => createAdminClient()

export async function groupsOf(storeId: string): Promise<Group[]> {
  const { data, error } = await db().from("store_groups").select("id, name, about, access, position").eq("store_id", storeId).order("position").order("created_at")
  return error ? [] : ((data ?? []) as Group[])
}

export async function myGroupStatus(groupIds: string[], email: string): Promise<Record<string, GroupStatus>> {
  if (!groupIds.length || !email) return {}
  const { data } = await db().from("store_group_members").select("group_id, status").in("group_id", groupIds).eq("email", email.toLowerCase())
  return Object.fromEntries((data ?? []).map((r) => [r.group_id, r.status as GroupStatus]))
}

export async function groupPeople(groupIds: string[]) {
  if (!groupIds.length) return []
  const { data } = await db().from("store_group_members").select("group_id, email, status, created_at").in("group_id", groupIds).order("created_at")
  return (data ?? []) as { group_id: string; email: string; status: "in" | "pending"; created_at: string }[]
}
