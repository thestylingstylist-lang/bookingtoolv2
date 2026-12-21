import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { isAdminEmail } from "@/lib/admin"
import { createStore } from "./actions"

export const dynamic = "force-dynamic"

// Sellers' stores on Marvberry.
export default async function Stores() {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) redirect("/login")
  const { data: stores, error } = await createAdminClient().from("stores").select("id, name, slug, stripe_account_id").order("created_at")
  return (
    <main className="relative mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Stores</h1>
      {error && <p className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">The store tables aren&rsquo;t in the database yet. Run supabase/stores.sql in Supabase&rsquo;s SQL editor.</p>}
      <ul className="mt-6 divide-y rounded-2xl bg-white/80 shadow-sm">
        {(stores ?? []).map((s) => (
          <li key={s.id} className="flex items-center justify-between px-5 py-4">
            <Link href={`/admin/stores/${s.id}`} className="font-medium">{s.name}</Link>
            <span className="text-sm text-neutral-500">/store/{s.slug} · {s.stripe_account_id ? "Stripe connected" : "Stripe not connected"}</span>
          </li>
        ))}
      </ul>
      <form action={createStore} className="mt-8 flex flex-wrap gap-3">
        <input name="name" placeholder="Store name" className="rounded-lg border px-3 py-2" required />
        <input name="slug" placeholder="web address, e.g. dorraine-ministry" className="rounded-lg border px-3 py-2" />
        <button className="rounded-lg bg-neutral-900 px-4 py-2 text-white">Add store</button>
      </form>
    </main>
  )
}
