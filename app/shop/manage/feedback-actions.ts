"use server"

import { createAdminClient } from "@/lib/supabase/admin"
import { ownerStore } from "./owner"

export type FeedbackResult = { ok: boolean; message: string }

// A store owner's note about Marvberry. Lands in Team › Feedback beside the agents' notes.
export async function sendShopFeedback(_prev: FeedbackResult | null, formData: FormData): Promise<FeedbackResult> {
  const message = String(formData.get("message") ?? "").trim()
  if (!message) return { ok: false, message: "Write your message first, then send." }
  if (message.length > 4000) return { ok: false, message: "That's a bit long. Keep it under 4,000 characters." }
  const store = await ownerStore()
  const { error } = await createAdminClient().from("feedback").insert({ agent_id: null, agent_email: store.owner_email ?? null, agent_name: `${store.name} (store)`, message })
  if (error) return { ok: false, message: "That didn't send. Try again in a moment." }
  return { ok: true, message: "Thank you. We read every note." }
}
