import { createServerClient } from "@supabase/ssr"
import { roomsCookie, ROOMS_COOKIE } from "@/lib/rooms"
import { NextResponse, type NextRequest } from "next/server"
import { isAdminEmail } from "@/lib/admin"

type CookieToSet = { name: string; value: string; options?: Record<string, unknown> }

// Keeps the agent's session fresh and guards the dashboard.
export async function proxy(request: NextRequest) {
  // A store member's Google sign-in that came back to the home page: send it on to finish in their store.
  const googleStore = request.cookies.get("mb_google_store")?.value
  if (request.nextUrl.pathname === "/" && request.nextUrl.searchParams.get("code") && googleStore && /^[a-z0-9-]+$/.test(googleStore)) {
    const to = new URL(`/store/${googleStore}/members/google`, request.url)
    to.searchParams.set("code", request.nextUrl.searchParams.get("code")!)
    return NextResponse.redirect(to, 303)
  }
  // The team's Google sign-in to the admin that came back to the home page: finish it there.
  if (request.nextUrl.pathname === "/" && request.nextUrl.searchParams.get("code") && request.cookies.get("mb_google_admin")?.value === "1") {
    const to = new URL("/admin/google", request.url)
    to.searchParams.set("code", request.nextUrl.searchParams.get("code")!)
    return NextResponse.redirect(to, 303)
  }
  // A store owner's Google sign-in that came back to the home page: finish it on the owner sign-in.
  if (request.nextUrl.pathname === "/" && request.nextUrl.searchParams.get("code") && request.cookies.get("mb_google_owner")?.value === "1") {
    const to = new URL("/shop/login/google", request.url)
    to.searchParams.set("code", request.nextUrl.searchParams.get("code")!)
    return NextResponse.redirect(to, 303)
  }
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options as never)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const path = request.nextUrl.pathname

  // Signed in with a temporary password from the team: choose your own first.
  if (user?.user_metadata?.must_change_password && path !== "/reset-password") {
    return NextResponse.redirect(new URL("/reset-password", request.url))
  }

  const guarded =
    path.startsWith("/dashboard") ||
    path.startsWith("/my-card") ||
    path.startsWith("/settings") ||
    path.startsWith("/start-here") ||
    path.startsWith("/bookings") ||
    path.startsWith("/calendar") ||
    path.startsWith("/clients") ||
    path.startsWith("/documents") ||
    path.startsWith("/templates") ||
    path.startsWith("/billing") ||
    path.startsWith("/admin") ||
    path.startsWith("/support")
  if (!user && guarded && path !== "/admin/google") {
    return NextResponse.redirect(new URL(path.startsWith("/admin") ? "/team" : "/agents", request.url))
  }

  // Trial over and not paid: the app waits on the billing page.
  // Clients' booking pages and portals are never touched by this.
  // The team account never sees realtor billing or the realtor dashboard.
  const admin = isAdminEmail(user?.email)
  if (admin && (path.startsWith("/dashboard") || path.startsWith("/billing"))) {
    return NextResponse.redirect(new URL("/admin", request.url))
  }

  if (user && !admin && guarded && !path.startsWith("/billing") && !path.startsWith("/admin") && !path.startsWith("/support")) {
    const { data: agent } = await supabase
      .from("agents")
      .select("trial_ends_at, subscription_status")
      .eq("id", user.id)
      .maybeSingle()
    // Free card accounts see Card, Calendar and Clients (plus settings and help), with no trial clock.
    let plan = "full"
    try {
      const { data: p } = await supabase.from("agents").select("plan").eq("id", user.id).maybeSingle()
      if (p?.plan === "card") plan = "card"
    } catch {}
    response.cookies.set("mb-plan", plan, { path: "/", sameSite: "lax" })
    if (plan === "card") {
      const open = ["/my-card", "/calendar", "/clients", "/settings"].some((x) => path.startsWith(x))
      if (!open) {
        const r = NextResponse.redirect(new URL("/my-card", request.url))
        r.cookies.set("mb-plan", plan, { path: "/", sameSite: "lax" })
        return r
      }
      return response
    }
    // Guided start: tell the menu which rooms are lit. (A room lights up from the page
    // itself once it's actually on screen: link prefetches look like visits here.)
    try {
      const { data: r } = await supabase.from("agents").select("rooms_opened").eq("id", user.id).maybeSingle()
      response.cookies.set(ROOMS_COOKIE, roomsCookie((r?.rooms_opened as string[] | null) ?? null), { path: "/", sameSite: "lax" })
    } catch {}
    const ended = !!agent?.trial_ends_at && new Date(agent.trial_ends_at).getTime() <= Date.now()
    const paid = ["active", "trialing", "past_due"].includes(agent?.subscription_status ?? "")
    if (ended && !paid) {
      return NextResponse.redirect(new URL("/billing", request.url))
    }
  }
  if (user && (path === "/agents" || path === "/signup" || path === "/team" || path === "/card")) {
    return NextResponse.redirect(new URL(admin ? "/admin" : "/dashboard", request.url))
  }

  return response
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/my-card/:path*",
    "/settings/:path*",
    "/start-here/:path*",
    "/bookings/:path*",
    "/calendar/:path*",
    "/clients/:path*",
    "/documents/:path*",
    "/templates/:path*",
    "/billing/:path*",
    "/admin/:path*",
    "/support/:path*",
    "/agents",
    "/signup",
    "/card",
    "/team",
    "/reset-password",
    // Only when a sign-in code lands on the home page, never for ordinary visits.
    { source: "/", has: [{ type: "query", key: "code" }] },
  ],
}
