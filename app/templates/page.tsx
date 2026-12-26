import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { AGENT_SELECT, type AgentRow } from "@/lib/agent"
import AppShell from "@/app/app-shell"
import PdfUpload from "./pdf-upload"
import { loadAssistantName } from "@/lib/assistant-name"

export const dynamic = "force-dynamic"

type Template = {
  id: string
  title: string
  created_at: string
}

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams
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
  const assistantName = await loadAssistantName(supabase, user.id)

  const { data } = await supabase
    .from("document_templates")
    .select("id, title, created_at")
    .order("created_at", { ascending: false })
  const templates = (data ?? []) as Template[]
  const { data: pdfData } = await supabase
    .from("pdf_templates")
    .select("id, title, created_at, fields, kind")
    .order("created_at", { ascending: false })
  const pdfs = (pdfData ?? []) as (Template & { fields: unknown[]; kind?: string })[]

  return (
    <AppShell agent={agent}>
      <main className="mx-auto max-w-6xl px-6 py-12 sm:px-10">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium tracking-wide text-lxgold">
              Templates
            </p>
            <h1 className="mt-2 font-serif font-semibold tracking-tight text-3xl">Your documents</h1>
          </div>
          <div className="flex items-start gap-3">
            <PdfUpload />
            <Link
              href="/templates/new"
              className="rounded-lg bg-lxink px-5 py-2.5 text-sm font-medium text-lxbg transition-opacity hover:opacity-90"
            >
              New template
            </Link>
          </div>
        </div>

        {params.error && (
          <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
            Couldn&rsquo;t save that template. Please try again.
          </p>
        )}

        {templates.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-lxink/10 bg-card p-10 text-center">
            <h2 className="font-serif font-semibold tracking-tight text-xl">No templates yet.</h2>
            <p className="mt-2 text-lxink/60">
              Set up your agreement once in your own words, then send it to any
              client.
            </p>
          </div>
        ) : (
          <div className="mt-8 divide-y divide-lxink/5 overflow-hidden rounded-2xl border border-lxink/10 bg-card">
            {templates.map((t) => (
              <Link
                key={t.id}
                href={`/templates/edit?id=${t.id}`}
                className="flex items-center justify-between px-5 py-4 hover:bg-lxink/5"
              >
                <span className="font-medium">{t.title}</span>
                <span className="text-sm text-lxink/40">Edit</span>
              </Link>
            ))}
          </div>
        )}

        {pdfs.length > 0 && (
          <section className="mt-10">
            <h2 className="font-semibold tracking-tight text-lg">Your PDF forms</h2>
            <p className="mt-1 text-sm text-lxink/55">Your own forms, with your logo and layout. {assistantName} fills in the blanks.</p>
            <div className="mt-4 divide-y divide-lxink/5 overflow-hidden rounded-2xl border border-lxink/10 bg-card">
              {pdfs.map((t) => (
                <Link key={t.id} href={`/templates/pdf/${t.id}`} className="flex items-center justify-between px-5 py-4 hover:bg-lxink/5">
                  <span className="font-medium">
                    {t.title}
                    <span className="ml-2 text-xs font-normal text-lxink/45">{t.kind === "agreement" ? "Client agreement" : "Offer"}</span>
                  </span>
                  <span className="text-sm text-lxink/40">
                    {Array.isArray(t.fields) && t.fields.length ? `${t.fields.length} blanks · Edit` : "Place the blanks"}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
    </AppShell>
  )
}
