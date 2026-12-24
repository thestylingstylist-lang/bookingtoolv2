import type { Tab } from "./frame"

const P = "/shop/manage"
export const shopTabs = (on: string): Tab[] => [
  { href: `${P}/orders`, label: "Orders", icon: "orders" },
  { href: `${P}/products`, label: "Products", icon: "products" },
  { href: `${P}/customers`, label: "Customers", icon: "customers" },
  { href: `${P}/emails`, label: "Communication", icon: "mail" },
].map((t) => ({ ...t, on: t.label === on }))
export const bookingTabs = (on: string): Tab[] => [
  { href: `${P}/calendar`, label: "Calendar", icon: "calendar" },
  { href: `${P}/sessions`, label: "Live sessions", icon: "sessions" },
  { href: `${P}/clients`, label: "Clients", icon: "customers" },
].map((t) => ({ ...t, on: t.label === on }))
export const communityTabs = (on: string, _slug?: string): Tab[] => [
  { href: `${P}/community`, label: "Members", icon: "members" },
  { href: `${P}/community/posts`, label: "Posts", icon: "posts" },
  { href: `${P}/community/events`, label: "Events", icon: "sessions" },
  { href: `${P}/community/emails`, label: "Communication", icon: "mail" },
  { href: `${P}/community/settings`, label: "Settings", icon: "tag" },
].map((t) => ({ ...t, on: t.label === on }))
