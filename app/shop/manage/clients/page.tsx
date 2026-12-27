// Her clients, the sales view: who they are, what they book, how often they come, what they're worth,
// and who they brought in. A side panel holds each client's history, notes and formulas, and photos.
import Link from "next/link"
import { formatInTimeZone } from "date-fns-tz"
import { ownerStore } from "../owner"
import Frame, { panel, hint, btn } from "../frame"
import { bookingTabs } from "../tabs"
import { clients, allAppointments, statsFor, broughtIn, staff, tzOf, initials, STATUS_WORD, type Tier } from "@/lib/booking"
import { usd } from "@/lib/store"
import { createAdminClient } from "@/lib/supabase/admin"
import { setTier, addNote, deleteNote, addPhoto, saveClientCard } from "../booking/actions"
import SaveButton from "@/app/save-button"

export const dynamic = "force-dynamic"

const field = "w-full rounded-[12px] border border-[#E3DFD9] bg-white px-3.5 py-2.5 text-[14px] text-lxink"
const TIER_TONE: Record<Tier, string> = { VIP: "bg-lxink text-white", Regular: "bg-[#E9D8CF] text-lxink", New: "bg-[#F1EFEC] text-lxsoft" }
const every = (d: number | null) => (d == null ? "—" : d < 10 ? `every ${d} days` : d < 60 ? `every ${Math.round(d / 7)} weeks` : `every ${Math.round(d / 30)} months`)

export default async function Clients({ searchParams }: { searchParams: Promise<{ q?: string; f?: string; c?: string; t?: string; edit?: string }> }) {
  const store = await ownerStore()
  const p = await searchParams
  const tz = tzOf(store)
  const [people, appts, team] = await Promise.all([clients(store.id), allAppointments(store.id), staff(store, true)])
  const rows = people.map((c) => ({ c, s: statsFor(c, appts, store), b: broughtIn(c, people, appts, store) }))
  const term = (p.q ?? "").trim().toLowerCase()
  const f = (["VIP", "Regular", "New"] as const).find((t) => t === p.f)
  const list = rows
    .filter((r) => !term || [r.c.name, r.c.email, r.c.phone].some((v) => v?.toLowerCase().includes(term)))
    .filter((r) => !f || r.s.tier === f)
    .sort((a, b) => b.s.spent - a.s.spent || a.c.name.localeCompare(b.c.name))
  const open = rows.find((r) => r.c.id === p.c)
  const tab = p.t === "notes" ? "notes" : p.t === "gallery" ? "gallery" : "history"
  const base = `?${[term && `q=${encodeURIComponent(term)}`, f && `f=${f}`].filter(Boolean).join("&")}`
  const link = (extra: string) => base + (base.length > 1 ? "&" : "") + extra
  const date = (iso: string) => formatInTimeZone(new Date(iso), tz, "MMM d, yyyy")

  let notes: { id: string; kind: string; body: string; created_at: string }[] = []
  let photos: { id: string; url: string; caption: string | null; created_at: string }[] = []
  if (open) {
    const db = createAdminClient()
    const [n, ph] = await Promise.all([
      db.from("store_client_notes").select("*").eq("store_id", store.id).eq("client_id", open.c.id).order("created_at", { ascending: false }),
      db.from("store_client_photos").select("*").eq("store_id", store.id).eq("client_id", open.c.id).order("created_at", { ascending: false }),
    ]).catch(() => [{ data: [] }, { data: [] }] as const)
    notes = (n.data as typeof notes | null) ?? []
    photos = (ph.data as typeof photos | null) ?? []
  }
  const counts = { VIP: 0, Regular: 0, New: 0 } as Record<Tier, number>
  rows.forEach((r) => counts[r.s.tier]++)

  return (
    <Frame kicker="Booking" title="Clients" tabs={bookingTabs("Clients")} pills={[
      { href: `?${term ? `q=${encodeURIComponent(term)}` : ""}`, label: "Everyone", on: !f, count: rows.length },
      ...(["VIP", "Regular", "New"] as const).map((t) => ({ href: `?f=${t}${term ? `&q=${encodeURIComponent(term)}` : ""}`, label: t === "VIP" ? "VIP" : t === "Regular" ? "Regulars" : "New", on: f === t, count: counts[t] })),
    ]} action={<span className="flex flex-wrap gap-2"><Link href="/shop/manage/clients/import" className="inline-flex rounded-full bg-[#F1EFEC] px-5 py-2.5 text-[13.5px] text-lxink no-underline">Bring clients over</Link><Link href={link("edit=new")} className={btn}>+ Add a client</Link></span>}>
      <form className="flex max-w-[420px] items-center gap-2 rounded-full border border-[#E3DFD9] bg-white px-4 py-2">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-lxsoft" aria-hidden><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></svg>
        {f && <input type="hidden" name="f" value={f} />}
        <input name="q" defaultValue={term} placeholder="Search by name, email or phone" className="w-full border-0 bg-transparent text-[14px] text-lxink outline-none placeholder:text-lxsoft" />
      </form>

      {p.edit === "new" && (
        <form action={saveClientCard.bind(null, null)} className={panel + " grid gap-4 py-6 sm:grid-cols-4"}>
          <input name="name" required placeholder="Name" className={field} />
          <input name="email" type="email" placeholder="Email" className={field} />
          <input name="phone" placeholder="Phone" className={field} />
          <select name="referred_by" defaultValue="" className={field}><option value="">Brought in by no one</option>{people.map((c) => <option key={c.id} value={c.id}>Brought in by {c.name}</option>)}</select>
          <div className="flex items-center gap-4 sm:col-span-4"><SaveButton className={btn}>Add client</SaveButton><Link href={base} className="text-[13px] text-lxsoft">Cancel</Link></div>
        </form>
      )}

      <section className={panel + " overflow-x-auto py-2"}>
        {list.length === 0 && <div className="py-10 text-center"><p className="m-0 font-lux text-[24px] text-lxink">{rows.length ? "No one matches that." : "Your clients will gather here."}</p><p className={hint + " mt-2"}>Everyone who books, online or by you, gets a page here with their history, what they spend and how often they come.</p></div>}
        {list.length > 0 && (
          <table className="w-full min-w-[760px] border-collapse text-left">
            <thead><tr className="text-[11px] uppercase tracking-[.14em] text-lxsoft">{["Client", "Usually books", "Lifetime value", "Comes", "Brought in", ""].map((h) => <th key={h} className="border-b border-[#EEEBE6] py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {list.map(({ c, s, b }) => (
                <tr key={c.id} className="border-b border-[#EEEBE6] last:border-0">
                  <td className="py-4 pr-4">
                    <Link href={link(`c=${c.id}`)} className="flex items-center gap-3 no-underline">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#F1EFEC] text-[13px] text-lxink">{initials(c.name)}</span>
                      <span className="min-w-0"><span className="block truncate text-[15px] text-lxink">{c.name}</span><span className="block truncate text-[12.5px] text-lxsoft">{c.phone || c.email || "No contact yet"}</span></span>
                    </Link>
                  </td>
                  <td className="py-4 pr-4 text-[13.5px] text-lxink">{s.favorite ?? "—"}{s.last && <span className="block text-[12px] text-lxsoft">Last {date(s.last.starts_at)}</span>}</td>
                  <td className="py-4 pr-4"><span className="font-lux text-[20px] text-lxink">{usd(s.spent)}</span><span className="block text-[12px] text-lxsoft">{s.visits} visit{s.visits === 1 ? "" : "s"}</span></td>
                  <td className="py-4 pr-4 text-[13.5px] text-lxink">{s.everyDays == null ? "—" : every(s.everyDays)}</td>
                  <td className="py-4 pr-4 text-[13.5px] text-lxink">{b.count ? `${b.count} · ${usd(b.value)}` : "—"}</td>
                  <td className="py-4 text-right"><span className={"rounded-full px-3 py-1 text-[11.5px] " + TIER_TONE[s.tier]}>{s.tier}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {open && (() => {
        const { c, s, b } = open
        const mine = appts.filter((a) => a.client_id === c.id).sort((x, y) => y.starts_at.localeCompare(x.starts_at))
        const due = s.last && s.everyDays ? new Date(new Date(s.last.starts_at).getTime() + s.everyDays * 86400000) : null
        const referrer = people.find((x) => x.id === c.referred_by)
        return (
          <div className="fixed inset-0 z-[60] flex justify-end bg-[rgba(24,20,16,.35)]">
            <Link href={base} aria-label="Close" className="flex-1" />
            <div className="h-full w-full max-w-[520px] overflow-y-auto bg-[#FBFAF8] px-7 py-7">
              <div className="flex items-center justify-between">
                <Link href={base} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full bg-white text-[18px] text-lxink no-underline">×</Link>
                <Link href={`/shop/manage/calendar?new=1&client=${c.id}`} className={btn}>+ Book</Link>
              </div>
              <div className="mt-4 text-center">
                <span className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-[#E9D8CF] font-lux text-[34px] text-lxink">{initials(c.name)}</span>
                <p className="m-0 mt-4 font-lux text-[34px] leading-tight text-lxink">{c.name}</p>
                <p className="m-0 mt-1 text-[14px] text-lxsoft">{[c.phone, c.email].filter(Boolean).join(" · ") || "No contact yet"}</p>
                <div className="mt-3 flex items-center justify-center gap-3">
                  <span className={"rounded-full px-3 py-1 text-[11.5px] " + TIER_TONE[s.tier]}>{s.tier}{s.tier === "VIP" ? " client" : ""}</span>
                  <span className="text-[11px] uppercase tracking-[.14em] text-lxsoft">Client since {formatInTimeZone(new Date(s.first?.starts_at ?? c.created_at), tz, "yyyy")}</span>
                </div>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                {[["Lifetime value", usd(s.spent)], ["Visits", String(s.visits)], ["No shows", String(s.noShows)]].map(([k, v]) => (
                  <div key={k} className="rounded-[16px] bg-white py-4"><p className="m-0 text-[10.5px] uppercase tracking-[.14em] text-lxsoft">{k}</p><p className="m-0 mt-1 font-lux text-[26px] leading-none text-lxink">{v}</p></div>
                ))}
              </div>
              <div className="mt-5 grid gap-2 border-y border-[#E3DFD9] py-4 text-[13.5px] text-lxink">
                <p className="m-0 flex justify-between"><span className="text-lxsoft">Usually books</span>{s.favorite ?? "—"}</p>
                <p className="m-0 flex justify-between"><span className="text-lxsoft">Comes</span>{every(s.everyDays)}</p>
                <p className="m-0 flex justify-between"><span className="text-lxsoft">{s.next ? "Next visit" : "Due back around"}</span>{s.next ? date(s.next.starts_at) : due ? date(due.toISOString()) : "—"}</p>
                <p className="m-0 flex justify-between"><span className="text-lxsoft">Brought in</span>{b.count ? `${b.count} ${b.count === 1 ? "person" : "people"} · ${usd(b.value)}` : "No one yet"}</p>
                {referrer && <p className="m-0 flex justify-between"><span className="text-lxsoft">Came through</span><Link href={link(`c=${referrer.id}`)} className="text-lxink">{referrer.name}</Link></p>}
              </div>
              <form action={setTier.bind(null, c.id)} className="mt-4 flex items-center gap-3 text-[13px]">
                <span className="text-lxsoft">Set by hand</span>
                <select name="tier" defaultValue={c.tier ?? ""} className="rounded-[10px] border border-[#E3DFD9] bg-white px-2.5 py-1.5"><option value="">Count it for me</option><option value="VIP">VIP</option><option value="Regular">Regular</option><option value="New">New</option></select>
                <SaveButton className="rounded-full border border-lxink px-4 py-1.5 text-[12.5px] text-lxink">Save</SaveButton>
              </form>

              <nav className="mt-6 flex gap-6 border-b border-[#E3DFD9]">
                {[["history", "History"], ["notes", "Notes & formulas"], ["gallery", "Photos"]].map(([k, l]) => (
                  <Link key={k} href={link(`c=${c.id}&t=${k}`)} className={"-mb-px pb-3 text-[14px] no-underline " + (tab === k ? "border-b border-lxink text-lxink" : "text-lxsoft")}>{l}</Link>
                ))}
              </nav>
              {tab === "history" && (
                <div className="mt-4 grid gap-3">
                  {mine.length === 0 && <p className={hint}>No visits yet.</p>}
                  {mine.map((a) => (
                    <Link key={a.id} href={`/shop/manage/calendar?d=${formatInTimeZone(new Date(a.starts_at), tz, "yyyy-MM-dd")}&a=${a.id}`} className="block rounded-[16px] bg-white px-5 py-4 no-underline">
                      <div className="flex justify-between gap-3"><span className="text-[15px] text-lxink">{a.service_name}</span><span className="font-lux text-[18px] text-lxink">{usd(Math.max(a.paid_cents, a.price_cents))}</span></div>
                      <p className="m-0 mt-1 text-[12.5px] text-lxsoft">{date(a.starts_at)}{team.find((t) => t.id === a.staff_id) ? ` · with ${team.find((t) => t.id === a.staff_id)!.name}` : ""} · {STATUS_WORD[a.status]}</p>
                    </Link>
                  ))}
                </div>
              )}
              {tab === "notes" && (
                <div className="mt-4 grid gap-3">
                  <form action={addNote.bind(null, c.id)} className="grid gap-2">
                    <textarea name="body" required rows={3} placeholder="Colour formula, lash map, allergies, what she likes" className={field} />
                    <div className="flex items-center gap-3"><select name="kind" className="rounded-[10px] border border-[#E3DFD9] bg-white px-2.5 py-1.5 text-[13px]"><option value="note">Note</option><option value="formula">Formula</option></select><SaveButton className={btn}>Add</SaveButton></div>
                  </form>
                  {notes.map((n) => (
                    <div key={n.id} className="rounded-[16px] bg-white px-5 py-4">
                      <div className="flex justify-between text-[11px] uppercase tracking-[.14em] text-lxsoft"><span>{n.kind === "formula" ? "Formula" : "Note"} · {date(n.created_at)}</span><form action={deleteNote.bind(null, c.id, n.id)}><button className="uppercase tracking-[.14em] hover:text-lxink">Delete</button></form></div>
                      <p className="m-0 mt-2 whitespace-pre-wrap text-[14px] text-lxink">{n.body}</p>
                    </div>
                  ))}
                </div>
              )}
              {tab === "gallery" && (
                <div className="mt-4 grid gap-4">
                  <form action={addPhoto.bind(null, c.id)} className="flex flex-wrap items-center gap-3">
                    <input type="file" name="photo" accept="image/*" required className="text-[13px]" />
                    <input name="caption" placeholder="Caption" className={field + " max-w-[180px]"} />
                    <SaveButton className={btn}>Add photo</SaveButton>
                  </form>
                  {photos.length === 0 && <p className={hint}>Before and afters, her lash map, the look she wants. Only you see these.</p>}
                  <div className="grid grid-cols-3 gap-2">{photos.map((ph) => <a key={ph.id} href={ph.url} target="_blank" className="block"><img src={ph.url} alt={ph.caption ?? ""} className="aspect-square w-full object-cover" />{ph.caption && <span className="mt-1 block truncate text-[11.5px] text-lxsoft">{ph.caption}</span>}</a>)}</div>
                </div>
              )}
              <details className="mt-8 border-t border-[#E3DFD9] pt-4">
                <summary className="cursor-pointer text-[13px] text-lxsoft">Edit her details</summary>
                <form action={saveClientCard.bind(null, c.id)} className="mt-3 grid gap-3">
                  <input name="name" required defaultValue={c.name} className={field} />
                  <input name="email" type="email" defaultValue={c.email ?? ""} placeholder="Email" className={field} />
                  <input name="phone" defaultValue={c.phone ?? ""} placeholder="Phone" className={field} />
                  <select name="referred_by" defaultValue={c.referred_by ?? ""} className={field}><option value="">Brought in by no one</option>{people.filter((x) => x.id !== c.id).map((x) => <option key={x.id} value={x.id}>Brought in by {x.name}</option>)}</select>
                  <div><SaveButton className={btn}>Save</SaveButton></div>
                </form>
              </details>
            </div>
          </div>
        )
      })()}
    </Frame>
  )
}
