"use server"

import { createClient } from "@/lib/supabase/server"
import { cookies } from "next/headers"
import { ROOM_KEYS, ROOMS_COOKIE, isGuided, roomsCookie } from "@/lib/rooms"

// "Show everything": end the guided start and light every room.
export async function showEverything(): Promise<{ ok: boolean }> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { ok: false }
  const { error } = await supabase.from("agents").update({ rooms_opened: ROOM_KEYS }).eq("id", user.id)
  if (!error) (await cookies()).set(ROOMS_COOKIE, "all", { path: "/", sameSite: "lax" })
  return { ok: !error }
}

// A room is on screen for the first time: it lights up, and stays lit.
export async function openRoom(key: string): Promise<string> {
  if (!ROOM_KEYS.includes(key)) return "all"
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return "all"
  const { data } = await supabase.from("agents").select("rooms_opened").eq("id", user.id).maybeSingle()
  let opened = (data?.rooms_opened as string[] | null) ?? null
  if (isGuided(opened) && !opened.includes(key)) {
    opened = [...opened, key]
    await supabase.from("agents").update({ rooms_opened: opened }).eq("id", user.id)
  }
  const value = roomsCookie(opened)
  ;(await cookies()).set(ROOMS_COOKIE, value, { path: "/", sameSite: "lax" })
  return value
}
