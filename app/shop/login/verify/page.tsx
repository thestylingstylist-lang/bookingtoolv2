import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { pendingOwner } from "@/lib/owner-2fa"
import VerifyForm from "./form"

export const metadata: Metadata = { title: { absolute: "Your code · Marvberry Shop" }, robots: { index: false } }
export const dynamic = "force-dynamic"

export default async function Verify() {
  if (!(await pendingOwner())) redirect("/shop/login?expired=1")
  return (
    <main className="grid min-h-screen place-items-center bg-[#F4F3F1] px-6">
      <div className="w-full max-w-sm space-y-6">
        <p className="text-sm font-medium tracking-[0.3em] uppercase">Marvberry Shop</p>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Enter your code</h1>
          <p className="mt-1 text-sm text-neutral-600">Open Google Authenticator (or your authenticator app) and type the 6-digit code for Marvberry Shop.</p>
        </div>
        <VerifyForm />
        <p className="text-xs text-neutral-500">Lost your phone? Ask Marvberry to turn two-step sign-in off for your store.</p>
      </div>
    </main>
  )
}
