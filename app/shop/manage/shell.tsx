"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"

const P = "/shop/manage"
const ICON: Record<string, React.ReactNode> = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9v12h14V9" /><path d="M10 21v-6h4v6" /></>,
  orders: <><path d="M3.5 13.5 6 5h12l2.5 8.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19z" /><path d="M3.5 13.5H8.5l1.2 2.5h4.6l1.2-2.5h5" /></>,
  products: <><path d="M3.5 12.5 11.5 4.5H20v8.5l-8 8z" /><circle cx="15.5" cy="9" r="1.3" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="1" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  community: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.1.7 3.5 2.8 3.5 5.7" /></>,
  page: <><rect x="3.5" y="4" width="17" height="16" rx="1" /><path d="M3.5 9h17M8 13h8M8 16.5h5" /></>,
  store: <><path d="M4 9.5 5.5 4h13L20 9.5" /><path d="M4 9.5h16v1a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.3 0z" /><path d="M5.5 12.5V20h13v-7.5M10 20v-4h4v4" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
}
const Icon = ({ k }: { k: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">{ICON[k]}</svg>
)

const MAIN = [
  { href: P, label: "Home", k: "home" },
  { href: `${P}/orders`, label: "Orders", k: "orders" },
  { href: `${P}/products`, label: "Products", k: "products" },
  { href: `${P}/calendar`, label: "Calendar", k: "calendar" },
  { href: `${P}/community`, label: "Community", k: "community" },
  { href: `${P}/page`, label: "Your page", k: "page" },
]

export default function ShopShell({ name, slug, logo, children }: { name: string; slug: string; logo: string | null; children: React.ReactNode }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [path])
  const item = (i: { href: string; label: string; k: string }) => {
    const on = i.href === P ? path === P : path === i.href || path.startsWith(i.href + "/")
    return (
      <Link key={i.href} href={i.href} className={"relative flex items-center gap-3 rounded-[2px] px-3 py-2 text-[13.5px] no-underline transition-colors " + (on ? "bg-white text-lxink before:absolute before:inset-y-1.5 before:left-0 before:w-px before:bg-lxgold" : "text-lxink/60 hover:bg-white/60 hover:text-lxink")}>
        <Icon k={i.k} />{i.label}
      </Link>
    )
  }
  const menu = (
    <>
      <div className="px-3">
        <a href={P} className="block font-lux text-[26px] leading-none tracking-[.04em] text-lxgold no-underline">marvberry</a>
        <p className="m-0 mt-1 text-[10.5px] uppercase tracking-[.3em] text-lxsoft">Shop</p>
      </div>
      <nav className="mt-8 flex-1 space-y-1">
        {MAIN.map(item)}
        <p className="m-0 px-3 pb-1 pt-6 text-[11px] uppercase tracking-[.18em] text-lxsoft">Your store</p>
        <a href={`/store/${slug}`} target="_blank" className="flex items-center gap-3 rounded-[2px] px-3 py-2 text-[13.5px] text-lxink/60 no-underline hover:bg-white/60 hover:text-lxink"><Icon k="store" />View store</a>
        <a href={`/store/${slug}/community`} target="_blank" className="flex items-center gap-3 rounded-[2px] px-3 py-2 text-[13.5px] text-lxink/60 no-underline hover:bg-white/60 hover:text-lxink"><Icon k="community" />Open the community</a>
      </nav>
      <div className="space-y-1">
        {item({ href: `${P}/settings`, label: "Settings", k: "settings" })}
        <div className="mt-3 flex items-center gap-3 border-t border-[rgba(194,164,107,.45)] px-3 pt-4">
          {logo ? <img src={logo} alt="" className="h-8 w-8 rounded object-cover" /> : <span className="grid h-8 w-8 place-items-center rounded bg-lxink font-lux text-sm text-white">{name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("")}</span>}
          <span className="min-w-0 flex-1 truncate font-lux text-[15px] text-lxink">{name}</span>
        </div>
        <form action="/shop/manage/signout" method="post" className="px-3 pt-2"><button className="text-xs text-lxink/45 underline underline-offset-2 hover:text-lxink">Sign out</button></form>
      </div>
    </>
  )
  return (
    <div className="mb-app flex min-h-screen flex-col bg-lxbg text-lxink sm:flex-row">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-lxink/5 bg-white/75 px-3 backdrop-blur-xl sm:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-black/5">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <p className="truncate font-lux text-[22px] tracking-[.04em] text-lxgold">marvberry</p>
      </header>
      <div className={"fixed inset-0 z-50 sm:hidden " + (open ? "pointer-events-auto" : "pointer-events-none")} aria-hidden={!open}>
        <div onClick={() => setOpen(false)} className={"absolute inset-0 bg-black/40 transition-opacity " + (open ? "opacity-100" : "opacity-0")} />
        <aside className={"absolute left-0 top-0 flex h-full w-72 max-w-[85vw] flex-col bg-[#F8F8F8] px-4 py-6 shadow-2xl transition-transform " + (open ? "translate-x-0" : "-translate-x-full")}>{menu}</aside>
      </div>
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-[rgba(194,164,107,.45)] bg-lxbg px-4 py-6 sm:flex">{menu}</aside>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  )
}
