import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { formatSlot } from "@/lib/slots"
import { AGENT_SELECT, type AgentRow } from "@/lib/agent"
import AppShell from "@/app/app-shell"
import { addClientFromBooking, deleteBooking } from "@/app/clients/actions"
import RowMenu from "@/app/row-menu"

export const dynamic = "force-dynamic"

type Booking = {
  id: string
  first_name: string
  last_name: string
  email: string | null
  phone: string | null
  meeting_type: string
  slot_start: string
  looking_to: string | null
  notes: string | null
}

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ added?: string; deleted?: string; error?: string }>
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

  const { data, error } = await supabase
    .from("bookings")
    .select("id, first_name, last_name, email, phone, meeting_type, slot_start, looking_to, notes")
    .order("slot_start", { ascending: true })

  const bookings = (data ?? []) as Booking[]

  // Which of these bookings have already been turned into a client?
  const { data: clientRows } = await supabase
    .from("clients")
    .select("id, booking_id")
    .not("booking_id", "is", null)
  // booking id -> the client it became, so that row can open the client page
  const clientFor = new Map((clientRows ?? []).map((c) => [c.booking_id as string, c.id as string]))

  const now = Date.now()

  return (
    <AppShell agent={agent}>
    <main className="mx-auto max-w-6xl px-6 py-12 sm:px-10">
      <p className="text-sm font-medium tracking-wide text-lxgold">Bookings</p>
      <h1 className="mt-2 font-serif font-semibold tracking-tight text-3xl">Your consultations</h1>

      {params.added === "1" && (
        <p className="mt-6 rounded-lg bg-lxgold/10 px-4 py-3 text-sm text-lxgold">
          Added to your clients.
        </p>
      )}
      {params.added === "exists" && (
        <p className="mt-6 rounded-lg bg-lxgold/10 px-4 py-3 text-sm text-lxgold">
          That person is already one of your clients.
        </p>
      )}
      {params.deleted && (
        <p className="mt-6 rounded-lg bg-lxgold/10 px-4 py-3 text-sm text-lxgold">
          Booking deleted.
        </p>
      )}
      {params.error === "delete" && (
        <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          Couldn&rsquo;t delete that booking. Please try again.
        </p>
      )}
      {(error || params.error === "add") && (
        <p className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {params.error === "add"
            ? "That client didn\u2019t save. Try Add as client again."
            : "Your bookings didn\u2019t load. Refresh the page to try again."}
        </p>
      )}

      {bookings.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-lxink/10 bg-card p-10 text-center">
          <h2 className="font-serif font-semibold tracking-tight text-xl">No bookings yet.</h2>
          <p className="mt-2 text-lxink/60">
            Share your booking link, and new consultations will land here.
          </p>
        </div>
      ) : (
        <div className="mt-8 sm:overflow-x-auto rounded-2xl border border-lxink/10 bg-card">
          <table className="stack-sm w-full text-left text-sm">
            <thead className="border-b border-lxink/10 text-lxink">
              <tr>
                <th className="px-5 py-3 font-medium">When</th>
                <th className="px-5 py-3 font-medium">Client</th>
                <th className="px-5 py-3 font-medium">Contact</th>
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Looking to</th>
                <th className="px-5 py-3 font-medium">Notes</th>
                <th className="px-5 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => {
                const past = new Date(b.slot_start).getTime() < now
                const clientId = clientFor.get(b.id)
                const isClient = !!clientId
                return (
                  <tr
                    key={b.id}
                    className={"border-b border-lxink/5 last:border-0 " + (past ? "text-lxink/70" : "")}
                  >
                    <td className="cell-lead px-5 py-4 whitespace-nowrap">
                      {formatSlot(b.slot_start, agent.timezone)}
                    </td>
                    <td className="px-5 py-4 text-[15px] sm:text-sm">
                      {clientId ? (
                        <Link href={`/clients/${clientId}`} className="font-medium underline-offset-4 hover:underline">
                          {b.first_name} {b.last_name}
                        </Link>
                      ) : (
                        <>
                          {b.first_name} {b.last_name}
                        </>
                      )}
                    </td>
                    <td data-label="Contact" className={"px-5 py-4" + (b.phone || b.email ? "" : " empty-sm")}>
                      <div className="flex flex-col">
                        {b.phone && <span>{b.phone}</span>}
                        {b.email && <span className="text-lxink/80">{b.email}</span>}
                      </div>
                    </td>
                    <td data-label="Type" className="px-5 py-4">{b.meeting_type === "phone" ? "Phone" : "Video"}</td>
                    <td data-label="Looking to" className={"px-5 py-4 whitespace-nowrap" + (b.looking_to ? "" : " empty-sm")}>{b.looking_to || "\u2014"}</td>
                    <td data-label="Notes" className={"min-w-[14rem] max-w-sm px-5 py-4 whitespace-pre-line" + (b.notes ? "" : " empty-sm")}>{b.notes || "\u2014"}</td>
                    <td className="cell-act px-5 py-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1">
                      {isClient ? (
                        <Link
                          href={`/clients/${clientId}`}
                          className="inline-flex items-center rounded-lg border border-lxink/20 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-lxink hover:text-lxbg"
                        >
                          Open client
                        </Link>
                      ) : (
                        <form action={addClientFromBooking}>
                          <input type="hidden" name="bookingId" value={b.id} />
                          <button
                            type="submit"
                            className="rounded-lg border border-lxink/20 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-lxink hover:text-lxbg"
                          >
                            Add as client
                          </button>
                        </form>
                      )}
                      <RowMenu
                        action={deleteBooking}
                        id={b.id}
                        label={`${b.first_name} ${b.last_name}`.trim() || "booking"}
                        confirmText={
                          isClient
                            ? "Delete this booking? Their client file stays. This can't be undone."
                            : "Delete this booking? This can't be undone."
                        }
                      />
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
    </AppShell>
  )
}
