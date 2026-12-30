// Your stores: every business you run on Marvberry, under one sign-in. Each has its own website,
// back office and plan. Pick one to open it, or start another.
import Link from "next/link"
import { ownerStore } from "../owner"
import Frame, { panel, hint, btn } from "../frame"
import { storesFor } from "@/lib/my-stores"
import { shopPlan } from "../settings/billing"
import { openStore, addStore } from "./actions"

export const dynamic = "force-dynamic"

const PLAN: Record<string, string> = { active: "Plan active", past_due: "Payment due", canceled: "Plan ended", none: "No plan yet" }

export default async function Stores({ searchParams }: { searchParams: Promise<{ add?: string; e?: string }> }) {
  const q = await searchParams
  const current = await ownerStore()
  const email = (current.owner_email ?? "").toLowerCase()
  const mine = email ? await storesFor(email) : []
  const list = mine.length ? mine : [{ id: current.id, name: current.name, slug: current.slug, logo_url: current.logo_url, created_at: "" }]
  const plans = await Promise.all(list.map((s) => (email ? shopPlan(s.id, email) : Promise.resolve({ status: "none" as const }))))
  const adding = q.add === "1"

  return (
    <Frame kicker="Your account" title="Your stores">
      <p className={hint + " -mt-2 max-w-[620px]"}>Every business you run on Marvberry, under one sign-in. Each store has its own website, back office and plan.</p>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((s, i) => {
          const here = s.id === current.id
          const st = plans[i].status
          return (
            <section key={s.id} className={panel + " flex flex-col !p-0 overflow-hidden" + (here ? " ring-1 ring-lxink" : "")}>
              <div className="grid aspect-[16/9] place-items-center bg-[#F1EFEC] px-8">
                {s.logo_url ? <img src={s.logo_url} alt={s.name} className="max-h-[56%] max-w-[70%] object-contain" /> : <span className="text-center font-lux text-[30px] leading-tight text-lxink">{s.name}</span>}
              </div>
              <div className="flex flex-1 flex-col gap-4 px-6 py-5">
                <div className="min-w-0">
                  <div className="flex items-center justify-between gap-3">
                    <p className="m-0 truncate font-lux text-[22px] text-lxink">{s.name}</p>
                    {here && <span className="shrink-0 rounded-full bg-lxink px-2.5 py-0.5 text-[11px] text-white">Open now</span>}
                  </div>
                  <a href={`/store/${s.slug}`} target="_blank" className="mt-1 block truncate text-[13px] text-lxsoft no-underline hover:text-lxink">marvberry.com/store/{s.slug} ↗</a>
                </div>
                <div className="mt-auto flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-[13px] text-lxink"><i className={"h-2 w-2 rounded-full " + (st === "active" ? "bg-lxink" : st === "past_due" ? "bg-[#B3423A]" : "bg-[#CFCAC2]")} />{PLAN[st]}</span>
                  {here
                    ? <Link href="/shop/manage" className="rounded-full border border-lxink px-4 py-2 text-[13px] text-lxink no-underline">Go to back office</Link>
                    : <form action={openStore.bind(null, s.id)}><button className={btn} style={{ borderRadius: 999 }}>Open</button></form>}
                </div>
              </div>
            </section>
          )
        })}

        {email && (adding ? (
          <form action={addStore} className={panel + " flex flex-col justify-center gap-4 py-8"}>
            <p className="m-0 font-lux text-[22px] text-lxink">Start another business</p>
            <p className={hint}>It gets its own website, back office and plan. You&rsquo;ll set it up from its Start here list.</p>
            <label className="grid gap-1.5 text-[12.5px] text-lxsoft">Business name
              <input name="name" required maxLength={80} autoFocus placeholder="Maison Ivy Studio" className="rounded-[12px] border border-[#E3DFD9] bg-white px-4 py-3 text-[15px] text-lxink outline-none focus:border-lxink" />
            </label>
            {q.e && <p className="m-0 text-[13px] text-[#B3423A]">{q.e === "name" ? "Give the business a name first." : "That didn't save. Try again in a moment."}</p>}
            <div className="flex items-center gap-4"><button className={btn} style={{ borderRadius: 999 }}>Create the store</button><Link href="/shop/manage/stores" className="text-[13.5px] text-lxsoft">Cancel</Link></div>
          </form>
        ) : (
          <Link href="?add=1" className="grid min-h-[260px] place-items-center rounded-[22px] border border-dashed border-[#CFCAC2] text-center no-underline transition-colors hover:border-lxink">
            <span><span className="block font-lux text-[34px] leading-none text-lxink">+</span><span className="mt-3 block font-lux text-[20px] text-lxink">Start another business</span><span className="mt-1 block text-[13px] text-lxsoft">Its own website and plan, same sign-in</span></span>
          </Link>
        ))}
      </div>
    </Frame>
  )
}
