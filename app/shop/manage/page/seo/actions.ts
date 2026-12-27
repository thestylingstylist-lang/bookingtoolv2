"use server"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createAdminClient } from "@/lib/supabase/admin"
import { ownerStore } from "../../owner"
import { KINDS, type Seo } from "@/lib/seo"

const S = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max)
const url = (v: string) => (!v ? "" : /^https?:\/\//i.test(v) ? v : `https://${v.replace(/^@/, "")}`)

async function upload(storeId: string, file: File | null) {
  if (!file || !file.size || file.size > 5 * 1024 * 1024 || !file.type.startsWith("image/")) return null
  const db = createAdminClient()
  const ext = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "") || "png"
  const path = `${storeId}/seo-${crypto.randomUUID()}.${ext}`
  const { error } = await db.storage.from("store-images").upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type })
  return error ? null : db.storage.from("store-images").getPublicUrl(path).data.publicUrl
}

export async function saveSeo(form: FormData) {
  const store = await ownerStore()
  const old = (store.seo ?? {}) as Seo
  const icon = await upload(store.id, form.get("icon_file") as File | null)
  const share = await upload(store.id, form.get("share_file") as File | null)
  const kind = S(form, "kind")
  const seo: Seo = {
    title: S(form, "title", 70), description: S(form, "description", 170), kind: KINDS.some(([k]) => k === kind) ? kind : "LocalBusiness",
    street: S(form, "street", 120), city: S(form, "city", 60), region: S(form, "region", 40), zip: S(form, "zip", 12), country: S(form, "country", 2).toUpperCase() || "US",
    phone: S(form, "phone", 30), hours: S(form, "hours", 400), area: S(form, "area", 120), about: S(form, "about", 1200), founder: S(form, "founder", 80), since: S(form, "since", 4),
    instagram: url(S(form, "instagram")), facebook: url(S(form, "facebook")), tiktok: url(S(form, "tiktok")), youtube: url(S(form, "youtube")), gbp: url(S(form, "gbp")),
    icon: form.get("icon_clear") ? "" : icon ?? old.icon ?? "", share: form.get("share_clear") ? "" : share ?? old.share ?? "",
  }
  const { error } = await createAdminClient().from("stores").update({ seo }).eq("id", store.id)
  if (error) { console.error("[seo]", error.message); redirect("/shop/manage/page/seo?e=1") }
  revalidatePath(`/store/${store.slug}`, "layout")
  revalidatePath("/shop/manage/page/seo")
  redirect("/shop/manage/page/seo?saved=1")
}
