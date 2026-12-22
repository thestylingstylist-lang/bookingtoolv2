import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/admin"
import StoreEditor from "./editor"

export const dynamic = "force-dynamic"

export default async function StoreAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) redirect("/login")
  return <StoreEditor id={(await params).id} />
}
