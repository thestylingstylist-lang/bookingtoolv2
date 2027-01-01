// Marvberry Office: Camille's and Nora's drafts, each waiting for the team's OK before it goes out.
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { isAdminEmail } from "@/lib/admin"
import { officeTasks } from "./data"
import TaskCard from "./task-card"

export const dynamic = "force-dynamic"

export default async function Office() {
  const { data: { user } } = await (await createClient()).auth.getUser()
  if (!user || !isAdminEmail(user.email)) redirect("/team")
  const tasks = await officeTasks()
  const camille = tasks.filter((t) => t.who === "Camille")
  const nora = tasks.filter((t) => t.who === "Nora")
  return (
    <main className="relative mx-auto max-w-4xl px-6 pb-20 pt-10">
      <p className="text-sm font-semibold tracking-wide text-[#16151a]/50">Marvberry Office</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-[#16151a]">Ready for your <em className="font-serif italic">OK</em></h1>
      <p className="mt-2 max-w-2xl text-[15px] text-[#16151a]/60">Camille follows up with new owners, and nothing of hers goes out until you approve it. Nora answers the Need help? chat herself; anything she passes to you waits here. Change any word first if it doesn&rsquo;t sound like Marvberry.</p>
      {([["Camille", "New owners", camille], ["Nora", "Support", nora]] as const).map(([who, role, list]) => (
        <section key={who} className="mt-10">
          <h2 className="text-xl font-semibold text-[#16151a]">{who} <span className="text-[15px] font-normal text-[#16151a]/50">· {role}</span></h2>
          {list.length === 0
            ? <p className="mt-3 rounded-2xl bg-white/70 p-5 text-sm text-[#16151a]/55">Nothing waiting. {who === "Camille" ? "Every owner has a card on file and has finished setup." : "Every owner has an answer."}</p>
            : <div className="mt-4 space-y-4">{list.map((t) => <TaskCard key={t.id} task={t} />)}</div>}
        </section>
      ))}
    </main>
  )
}
