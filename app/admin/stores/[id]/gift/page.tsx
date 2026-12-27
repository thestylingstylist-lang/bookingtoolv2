// Team: give a finished store as a gift. A personal note, free months, and a link she opens to claim it.
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/admin"
import { storeById } from "@/lib/store"
import { siteUrl } from "@/lib/stripe"
import { giftsOf } from "@/lib/gifts"
import { saveGift } from "./actions"

export const dynamic = "force-dynamic"
const NOTE: Record<string, [string, string]> = { saved: ["#3E6B47", "Saved. Copy the link and send it to her."], email: ["#A4453A", "Type her email."], sql: ["#A4453A", "That didn't save. Run the gifts SQL in Supabase first."] }
const when = (t: string | null) => (t ? new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "")

export default async function GiftAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> }) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) redirect("/team")
  const [{ id }, { e }] = await Promise.all([params, searchParams])
  const store = await storeById(id)
  if (!store) redirect("/admin/stores")
  const gift = (await giftsOf(id))[0] ?? null
  const link = gift ? `${siteUrl()}/gift/${gift.id}` : ""
  const field = "w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
  return (
    <main className="mx-auto max-w-2xl space-y-6 px-6 py-12">
      <a href={`/admin/stores/${id}`} className="text-sm underline">&larr; Back to {store.name}</a>
      <h1 className="text-2xl font-semibold">Give {store.name} as a gift</h1>
      <p className="text-sm text-neutral-600">She opens the link, reads your note, sees her finished website and claims it. Her free months start when she claims. Set her sign-in email on the store first, so she can sign in.</p>
      {e && NOTE[e] && <p className="text-sm" style={{ color: NOTE[e][0] }}>{NOTE[e][1]}</p>}
      {gift && <div className="space-y-2 rounded-xl border border-neutral-200 bg-white p-4">
        <p className="m-0 text-sm font-medium">Her gift link</p>
        <textarea readOnly value={link} rows={2} className={field} />
        <p className="m-0 text-xs text-neutral-500">{gift.claimed_at ? `Claimed ${when(gift.claimed_at)}. Free until ${when(gift.free_until)}.` : gift.opened_at ? `Opened ${when(gift.opened_at)}. Not claimed yet.` : "Not opened yet."}</p>
        <a href={link} target="_blank" className="text-sm underline">See what she sees</a>
      </div>}
      <form action={saveGift.bind(null, id, gift?.id ?? null)} className="grid gap-4">
        <label className="grid gap-1 text-xs text-neutral-600">Her email<input name="email" type="email" required defaultValue={gift?.email ?? store.owner_email ?? ""} className={field} /></label>
        <div className="grid grid-cols-2 gap-4">
          <label className="grid gap-1 text-xs text-neutral-600">Her first name<input name="to_name" defaultValue={gift?.to_name ?? ""} className={field} /></label>
          <label className="grid gap-1 text-xs text-neutral-600">From<input name="from_name" defaultValue={gift?.from_name ?? ""} placeholder="Your first name" className={field} /></label>
        </div>
        <label className="grid gap-1 text-xs text-neutral-600">Your note<textarea name="message" rows={9} defaultValue={gift?.message ?? ""} className={field} /></label>
        <label className="grid gap-1 text-xs text-neutral-600">Free months<select name="months" defaultValue={String(gift?.months ?? 1)} className={field}>{[1, 2, 3, 6, 12].map((m) => <option key={m} value={m}>{m}</option>)}</select></label>
        <button className="justify-self-start rounded-full bg-neutral-900 px-6 py-2.5 text-sm text-white">{gift ? "Save the gift" : "Make the gift"}</button>
      </form>
    </main>
  )
}
