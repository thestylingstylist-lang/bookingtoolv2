// Diana check: ten real moments, run as a test. Nothing is changed or sent.
import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import Runner from "./runner"
import { SCENARIOS } from "./scenarios"

export const metadata: Metadata = { title: "Diana check", robots: { index: false } }
export const maxDuration = 300

export default async function Page() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/agents?next=/diana-check")
  return <Runner titles={SCENARIOS.map((s) => s.title)} />
}
