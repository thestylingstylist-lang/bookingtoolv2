// The team makes a payment link for a new owner: her email in, a link out to send her.
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/admin"
import { storeById, signToken } from "@/lib/store"
import { siteUrl } from "@/lib/stripe"

export const dynamic = "force-dynamic"

export default async function PayLink({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ e?: string }> }) {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) redirect("/team")
  const [{ id }, { e }] = await Promise.all([params, searchParams])
  const store = await storeById(id)
  const email = (e ?? "").trim().toLowerCase()
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  const link = store && ok ? `${siteUrl()}/shop/pay/${encodeURIComponent(signToken({ st: store.id, e: email, k: "pay", x: Date.now() + 30 * 86400000 }))}` : ""
  return (
    <main className="mx-auto max-w-2xl space-y-5 px-6 py-12">
      <a href={`/admin/stores/${id}`} className="text-sm underline">&larr; Back to {store?.name ?? "the store"}</a>
      <h1 className="text-2xl font-semibold">Payment link</h1>
      {link ? (
        <>
          <p className="text-sm text-neutral-600">Send this to {email}. It opens the $9.99 a month Marvberry Shop checkout for {store!.name}, with no sign-in. It works for 30 days. The receipt goes to that email.</p>
          <textarea readOnly value={link} rows={4} className="w-full rounded-lg border border-neutral-300 p-3 text-sm" />
        </>
      ) : <p className="text-sm text-red-700">Type the owner's email to make the link.</p>}
    </main>
  )
}
