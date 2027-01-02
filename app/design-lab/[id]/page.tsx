// The team's Design Studio for one template: the same editor owners use, filled with a sample store.
import type { Metadata } from "next"
import { redirect, notFound } from "next/navigation"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/jost/300.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/admin"
import { savedTemplates, forStore, sampleServices, partsForKind } from "@/lib/templates"
import StudioEditor from "@/app/shop/manage/page/studio/editor"
import { saveTemplateStudio, uploadTeamPhoto, teamVideoUrl } from "@/app/admin/studio/actions"

export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: "Design lab", robots: { index: false } }

// A made-up store, so the template shows what an owner's page will look like.
const NAME = "Maison Ivy Studio"
const PRODUCTS = [
  { id: "p1", title: "Silk lash serum", image: "/login-bg.jpg", price: "$28" },
  { id: "p2", title: "Rose cleanser", image: "/brand/room.jpg", price: "$22" },
  { id: "p3", title: "Satin sleep mask", image: "/marvberry/254c89dcdc19b7f617306f5695940e0f.jpg", price: "$34" },
  { id: "p4", title: "Brow balm", image: "/marvberry/7279af0e4e6dc32b2128ac996777baaa.jpg", price: "$18" },
]

export default async function Lab({ params }: { params: Promise<{ id: string }> }) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) redirect("/team")
  const { id } = await params
  const t = (await savedTemplates(true)).find((x) => x.id === id)
  if (!t) notFound()
  return (
    <StudioEditor
      initial={forStore(t.studio, NAME, true)}
      live={t.published !== false}
      slug="maison-ivy" name={NAME} logo={null}
      products={PRODUCTS} services={sampleServices(t.kind)} parts={partsForKind(t.kind)}
      team={{ back: "/admin/studio", saveAction: async (json: string, live: boolean) => { "use server"; return saveTemplateStudio(id, json.split(NAME).join("{name}"), live) }, uploadAction: uploadTeamPhoto, videoAction: teamVideoUrl }}
    />
  )
}
