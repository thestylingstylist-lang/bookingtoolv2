import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/admin"
import { KINDS } from "@/lib/templates"
import StoreEditor from "./editor"
import { saveAsTemplate } from "./template-actions"

export const dynamic = "force-dynamic"

const NOTE: Record<string, string> = { saved: "Saved. It's now in every owner's Templates.", name: "Give the template a name and a type.", nopage: "This store hasn't built a Design Studio page yet.", error: "That didn't save. If this is the first one, run the new templates SQL in Supabase first.", missing: "Store not found." }

export default async function StoreAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ t?: string }> }) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) redirect("/team")
  const { id } = await params
  const { t } = await searchParams
  return (
    <>
      <StoreEditor id={id} />
      {/* Team: turn this store's finished page into a template. Photos are taken out; layout, colours, fonts and words stay. */}
      <form action={saveAsTemplate.bind(null, id)} style={{ maxWidth: 880, margin: "0 auto 60px", padding: "24px 28px", border: "1px solid #E3DFD9", borderRadius: 18, background: "#fff", display: "grid", gap: 12, fontSize: 14 }}>
        <b style={{ fontWeight: 500, fontSize: 16 }}>Save this page as a template</b>
        <span style={{ color: "#8B867E", fontSize: 13 }}>Layout, colours, fonts, motion and words are kept. The store's photos are taken out, and its name becomes the new owner&rsquo;s.</span>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input name="name" required maxLength={60} placeholder="Template name, like The Salon" style={{ flex: "1 1 240px", border: "1px solid #E3DFD9", borderRadius: 10, padding: "9px 12px", font: "inherit" }} />
          <select name="kind" defaultValue="beauty" style={{ border: "1px solid #E3DFD9", borderRadius: 10, padding: "9px 12px", font: "inherit" }}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <button style={{ border: 0, background: "#22201D", color: "#fff", borderRadius: 999, padding: "10px 20px", font: "inherit", cursor: "pointer" }}>Save template</button>
        </div>
        {t && NOTE[t] && <span style={{ fontSize: 13, color: t === "saved" ? "#3E6B47" : "#A4453A" }}>{NOTE[t]}</span>}
      </form>
    </>
  )
}
