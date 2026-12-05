// Guided start: the parts of Marvberry ("rooms") a new agent opens one at a time, with Diana.
// A room lights up the first time it's opened, and stays lit.
export const ROOMS: { key: string; href: string; label: string; what: string }[] = [
  { key: "card", href: "/my-card", label: "Card", what: "their card: finish it and share it, so they can start getting booked" },
  { key: "settings", href: "/settings", label: "Settings", what: "their details: name, brokerage, their broker's name and email, phone, booking hours (you can also save their business name for them)" },
  { key: "clients", href: "/clients", label: "Clients", what: "their clients, and the homes each one is considering" },
  { key: "calendar", href: "/calendar", label: "Calendar", what: "their calendar: showings, closings, open houses and personal time" },
  { key: "bookings", href: "/bookings", label: "Bookings", what: "everyone who books them through their card" },
  { key: "documents", href: "/dashboard?room=documents", label: "Your documents", what: "uploading their own documents (agreements, forms) for the team to set up before their private fitting" },
  { key: "templates", href: "/templates", label: "Templates", what: "their agreements and forms, ready to send (set up by the team at the private fitting)" },
]
export const ROOM_KEYS = ROOMS.map((r) => r.key)

// Which room a page belongs to, if any.
export function roomFor(path: string, search = ""): string | null {
  if (path === "/dashboard" && /(^|[?&])room=documents\b/.test(search)) return "documents"
  const r = ROOMS.find((x) => x.key !== "documents" && (path === x.href || path.startsWith(x.href + "/")))
  return r ? r.key : null
}

// Still in the guided start: a list exists (new agent) and not every room is lit yet.
export function isGuided(opened: string[] | null | undefined): opened is string[] {
  return Array.isArray(opened) && !ROOM_KEYS.every((k) => opened.includes(k))
}

// The cookie the menu reads: "all", or the lit rooms separated by commas.
export const ROOMS_COOKIE = "mb-rooms"
export function roomsCookie(opened: string[] | null | undefined): string {
  return isGuided(opened) ? opened.join(",") || "-" : "all"
}

// The silent first turn that tells Diana a new agent just walked in. Never shown.
export const OPEN_MARK = "[[first-visit]]"
