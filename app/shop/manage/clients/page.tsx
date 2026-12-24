import Link from "next/link"
import { createAdminClient } from "@/lib/supabase/admin"
import { ownerStore } from "../owner"
import Frame, { panel, hint } from "../frame"
import { bookingTabs } from "../tabs"
import { saveClient, deleteClient } from "./actions"
import SaveButton from "@/app/save-button"

type Client = { id: string; name: string; email: string | null; phone: string | null; notes: string | null; created_at: string }
const field = "w-full rounded-[12px] border border-[#E3DFD9] bg-white px-3.5 py-2.5 text-[14px] text-lxink"
const lab = "grid gap-1.5 text-[12px] text-lxsoft"

export default async function Clients({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const store = await ownerStore()
  const { edit } = await searchParams
  let clients: Client[] = []
  try {
    const { data } = await createAdminClient().from("store_clients").select("*").eq("store_id", store.id).order("name")
    clients = (data as Client[] | null) ?? []
  } catch {}
  const c = clients.find((x) => x.id === edit)
  return (
    <Frame kicker="Booking" title="Clients" tabs={bookingTabs("Clients")} action={<Link href="?edit=new" className="inline-flex rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline">+ Add a client</Link>}>
      {(edit === "new" || c) && (
        <form action={saveClient.bind(null, c?.id ?? null)} className={panel + " grid gap-4 py-6 sm:grid-cols-3"}>
          <h3 className="m-0 font-lux text-[24px] font-normal sm:col-span-3">{c ? c.name : "A new client"}</h3>
          <label className={lab}>Name<input name="name" required defaultValue={c?.name ?? ""} className={field} /></label>
          <label className={lab}>Email<input name="email" type="email" defaultValue={c?.email ?? ""} className={field} /></label>
          <label className={lab}>Phone<input name="phone" defaultValue={c?.phone ?? ""} className={field} /></label>
          <label className={lab + " sm:col-span-3"}>Notes<textarea name="notes" rows={3} defaultValue={c?.notes ?? ""} placeholder="What you talked about, what they're working on, what to follow up on" className={field} /></label>
          <div className="flex items-center gap-3 sm:col-span-3">
            <SaveButton className="rounded-full bg-lxink px-6 py-2.5 text-[13.5px] text-white">Save</SaveButton>
            <Link href="?" className="text-[13.5px] text-lxsoft">Cancel</Link>
            {c && <button formAction={deleteClient.bind(null, c.id)} className="ml-auto text-[13px] text-lxsoft underline">Remove this client</button>}
          </div>
        </form>
      )}
      <div className={panel + " py-2"}>
        {clients.length === 0 && <p className={hint + " py-5"}>The people you meet with live here, separate from your shop customers and community members.</p>}
        {clients.map((x) => (
          <Link key={x.id} href={`?edit=${x.id}`} className="grid gap-1 border-t border-[#EEEBE7] py-4 text-[14px] text-lxink no-underline first:border-0 md:grid-cols-[1.2fr_1.4fr_1fr_2fr] md:items-center md:gap-4">
            <span className="font-medium">{x.name}</span>
            <span className="text-lxsoft">{x.email ?? "—"}</span>
            <span className="text-lxsoft">{x.phone ?? "—"}</span>
            <span className="truncate text-[13px] text-lxsoft">{x.notes ?? ""}</span>
          </Link>
        ))}
      </div>
    </Frame>
  )
}
