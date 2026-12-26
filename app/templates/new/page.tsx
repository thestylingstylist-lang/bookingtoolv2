import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { AGENT_SELECT, type AgentRow } from "@/lib/agent"
import AppShell from "@/app/app-shell"
import TemplateEditor from "../template-editor"
import { createTemplate } from "../actions"

export const dynamic = "force-dynamic"

export default async function NewTemplatePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/agents")

  const { data: agentData } = await supabase
    .from("agents")
    .select(AGENT_SELECT)
    .eq("id", user.id)
    .maybeSingle()
  const agent = agentData as AgentRow | null
  if (!agent) redirect("/agents")

  return (
    <AppShell agent={agent}>
      <main className="mx-auto max-w-3xl px-6 py-12">
        <Link href="/templates" className="text-sm text-lxink/50 hover:text-lxink">
          &larr; Templates
        </Link>
        <h1 className="mt-2 font-serif font-semibold tracking-tight text-3xl">New template</h1>
        <div className="mt-8">
          <TemplateEditor action={createTemplate} />
        </div>
      </main>
    </AppShell>
  )
}
