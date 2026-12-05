"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { ROOMS } from "@/lib/rooms"
import { showEverything } from "./rooms-actions"

// Thin line icons, 24px grid, drawn with the current text color
const ICONS: Record<string, React.ReactNode> = {
  // lightbulb
  "/start-here": (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1.1 1.3 1.1 2.1V17h5v-1.1c0-.8.5-1.6 1.1-2.1A6 6 0 0 0 12 3z" />
    </>
  ),
  // house
  "/dashboard": (
    <>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9v12h14V9" />
      <path d="M10 21v-6h4v6" />
    </>
  ),
  // card
  "/my-card": (
    <>
      <rect x="6" y="2.5" width="12" height="19" rx="2" />
      <circle cx="12" cy="9" r="2.5" />
      <path d="M8.5 15.5h7M9.5 18h5" />
    </>
  ),
  // people
  "/clients": (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" />
      <path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.1.7 3.5 2.8 3.5 5.7" />
    </>
  ),
  // document
  "/templates": (
    <>
      <path d="M14 3H6v18h12V7z" />
      <path d="M14 3v4h4" />
      <path d="M9 12h6M9 16h6" />
    </>
  ),
  // calendar
  "/calendar": (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="1" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  // inbox tray: people who booked through your link
  "/bookings": (
    <>
      <path d="M3.5 13.5 6 5h12l2.5 8.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19z" />
      <path d="M3.5 13.5H8.5l1.2 2.5h4.6l1.2-2.5h5" />
    </>
  ),
  // gear
  "/settings": (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </>
  ),
}

function Icon({ href, size = 20 }: { href: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="shrink-0"
    >
      {ICONS[href]}
    </svg>
  )
}

const ITEMS: { href: string; label: string }[] = [
  { href: "/start-here", label: "Start here" },
  { href: "/dashboard", label: "Home" },
  { href: "/my-card", label: "Card" },
  { href: "/clients", label: "Clients" },
  { href: "/calendar", label: "Calendar" },
  { href: "/bookings", label: "Bookings" },
  { href: "/templates", label: "Templates" },
  { href: "/settings", label: "Settings" },
]

// Free card accounts see their card, calendar, clients and settings.
const CARD_PLAN = ["/my-card", "/calendar", "/clients", "/settings"]

export default function SidebarNav({ collapsed = false, plan = "full", lit = "all" }: { collapsed?: boolean; plan?: string; lit?: string }) {
  const pathname = usePathname()
  const router = useRouter()
  // Guided start: rooms not opened yet wait in the menu, dimmed. Each lights up once opened.
  const guided = plan !== "card" && lit !== "all"
  const litSet = new Set(lit.split(","))
  const isLit = (href: string) => {
    if (!guided) return true
    const room = ROOMS.find((r) => r.href === href)
    return !room || litSet.has(room.key)
  }

  return (
    <nav className={collapsed ? "flex flex-col items-center gap-3" : "space-y-1"}>
      {ITEMS.filter((i) => (plan !== "card" || CARD_PLAN.includes(i.href)) && !(guided && i.href === "/start-here")).map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + "/")
        const dim = !isLit(item.href) && !active

        if (collapsed) {
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-label={item.label}
              className={
                "group relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors " +
                (active ? "bg-lxink text-white shadow-sm" : dim ? "text-lxink/25 hover:text-lxink/50" : "text-lxink/60 hover:bg-white/70 hover:text-lxink")
              }
            >
              <Icon href={item.href} />
              <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-md bg-white px-2.5 py-1 text-xs font-medium text-lxink opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                {item.label}
              </span>
            </Link>
          )
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className={
              "relative flex items-center gap-3 rounded-[2px] px-3 py-2 text-[13.5px] transition-colors " +
              (active
                ? "bg-white text-lxink before:absolute before:inset-y-1.5 before:left-0 before:w-px before:bg-lxgold"
                : dim
                  ? "text-lxink/25 hover:text-lxink/50"
                  : "text-lxink/60 hover:bg-white/60 hover:text-lxink")
            }
          >
            <Icon href={item.href} size={18} />
            {item.label}
          </Link>
        )
      })}
      {guided && !collapsed && (
        <button
          type="button"
          onClick={async () => {
            await showEverything().catch(() => {})
            document.cookie = "mb-rooms=all; path=/"
            window.dispatchEvent(new Event("mb:rooms"))
            router.refresh()
          }}
          className="mt-3 px-3 text-left text-[12px] text-lxink/45 underline-offset-4 hover:text-lxink hover:underline"
        >
          Show everything
        </button>
      )}
    </nav>
  )
}
