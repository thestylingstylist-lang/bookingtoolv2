"use server"

import { cookies, headers } from "next/headers"
import { ACCESS_COOKIE, RESOURCES, makeToken, readToken, sendToKit } from "@/lib/resources"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// "Send me the guide": unlock the library for 30 days here, and send the personal link through Kit.
export async function signUp(_prev: { error?: string } | null, form: FormData): Promise<{ error?: string; ok?: boolean }> {
  const firstName = String(form.get("first_name") ?? "").trim().slice(0, 80)
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200)
  const slug = String(form.get("resource") ?? "cash-offer-guide")
  if (!firstName) return { error: "Add your first name." }
  if (!EMAIL.test(email)) return { error: "Add a valid email." }
  const res = RESOURCES.find((r) => r.slug === slug) ?? RESOURCES[0]
  const { token, expires } = makeToken(email)
  const h = await headers()
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("x-forwarded-host") ?? h.get("host")}`
  const k = await sendToKit({ firstName, email, link: `${process.env.VERCEL_ENV === "production" ? "https://marvberry.com" : origin}/resources?access=${token}`, tag: res.tag })
  if (!k.ok) console.error("[resources] Kit:", k.why)
  ;(await cookies()).set(ACCESS_COOKIE, token, { path: "/", expires, httpOnly: true, sameSite: "lax", secure: true })
  return { ok: true }
}

// Opened from the email link: remember the access on this device too.
export async function rememberAccess(token: string): Promise<boolean> {
  const t = readToken(token)
  if (!t) return false
  ;(await cookies()).set(ACCESS_COOKIE, token, { path: "/", expires: t.expires, httpOnly: true, sameSite: "lax", secure: true })
  return true
}
