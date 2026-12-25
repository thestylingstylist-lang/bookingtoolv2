import type { Metadata } from "next"
import OwnerSignIn from "./form"

export const metadata: Metadata = { title: { absolute: "Sign in · Marvberry Shop" }, robots: { index: false } }

export default async function OwnerLogin({ searchParams }: { searchParams: Promise<{ expired?: string; e?: string }> }) {
  const { expired, e } = await searchParams
  return (
    <main className="grid min-h-screen place-items-center bg-[#F4F3F1] px-6">
      <div className="w-full max-w-sm space-y-6">
        <p className="text-sm font-medium tracking-[0.3em] uppercase">Marvberry Shop</p>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Manage your store</h1>
          <p className="mt-1 text-sm text-neutral-600">Enter the email your store is under. Continue with Google, or sign in with your email and password.</p>
          {e === "nostore" && <p className="mt-2 text-sm text-red-700">That Google account isn&rsquo;t the email your store is under. Try another account, or use the email link below.</p>}
          {e === "google" && <p className="mt-2 text-sm text-red-700">Google didn&rsquo;t finish signing you in. Please try again.</p>}
          {expired && <p className="mt-2 text-sm text-red-700">That link has expired. Send yourself a new one.</p>}
        </div>
        <OwnerSignIn />
      </div>
    </main>
  )
}
