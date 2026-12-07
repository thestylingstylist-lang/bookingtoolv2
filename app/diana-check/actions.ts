"use server"

import { createClient } from "@/lib/supabase/server"
import { handleRequest, type ChatTurn } from "@/lib/agent-chat"
import { SCENARIOS } from "./scenarios"

export type Checked = { title: string; lines: { me: boolean; text: string; did?: string[] }[]; error?: string }

// Runs one moment as a test: Diana reads the agent's real records, and nothing is changed or sent.
export async function runScenario(i: number): Promise<Checked> {
  const s = SCENARIOS[i]
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || !s) return { title: s?.title ?? "", lines: [], error: "Sign in first." }
  const history: ChatTurn[] = []
  const lines: Checked["lines"] = []
  for (const said of s.turns) {
    history.push({ me: true, text: said })
    lines.push({ me: true, text: said })
    const log: { tool: string; input: Record<string, unknown> }[] = []
    const a = await handleRequest(supabase, user.id, history, null, { dry: true, log })
    history.push({ me: false, text: a.reply })
    lines.push({ me: false, text: a.reply, did: log.map((l) => `${l.tool} ${JSON.stringify(l.input)}`) })
    if (a.reason) return { title: s.title, lines, error: a.reason }
  }
  return { title: s.title, lines }
}
