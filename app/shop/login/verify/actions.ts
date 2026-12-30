"use server"

import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { ownerAuth, checkCode, pendingOwner, ownerCookie, PENDING_COOKIE } from "@/lib/owner-2fa"

// The second step: the 6-digit code from her authenticator app.
export async function verifyOwnerCode(_prev: unknown, form: FormData): Promise<{ error?: string }> {
  const who = await pendingOwner()
  if (!who) redirect("/shop/login?expired=1")
  const { secret } = await ownerAuth(who.st)
  if (!secret || !checkCode(String(form.get("code") ?? ""), secret)) return { error: "That code didn't match. Open your authenticator app and try the newest code." }
  const jar = await cookies()
  jar.set(...ownerCookie(who.st, who.e))
  jar.delete(PENDING_COOKIE)
  redirect(who.a ? "/shop/manage/stores" : "/shop/manage")
}
