"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"

const P = "/shop/manage"
const ICON: Record<string, React.ReactNode> = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9v12h14V9" /><path d="M10 21v-6h4v6" /></>,
  shop: <><path d="M4 9.5 5.5 4h13L20 9.5" /><path d="M4 9.5h16v1a2.7 2.7 0 0 1-5.3 0 2.7 2.7 0 0 1-5.4 0 2.7 2.7 0 0 1-5.3 0z" /><path d="M5.5 12.5V20h13v-7.5M10 20v-4h4v4" /></>,
  community: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.1.7 3.5 2.8 3.5 5.7" /></>,
  booking: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" /></>,
  design: <><path d="M4 20c4-1 5-3 5-6l7-9 3 3-9 7c-3 0-5 1-6 5z" /><circle cx="17.5" cy="6.5" r=".6" /></>,
  out: <><path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10" /></>,
  fold: <><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><path d="M9.5 4.5v15" /></>,
}
const Icon = ({ k }: { k: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">{ICON[k]}</svg>
)
const SHOP = ["/orders", "/products", "/customers", "/emails"].map((x) => P + x)
const BOOK = ["/calendar", "/sessions", "/clients"].map((x) => P + x)

export default function ShopShell({ name, slug, logo, children }: { name: string; slug: string; logo: string | null; children: React.ReactNode }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  // The menu on a laptop or desktop can be folded down to icons; it remembers her choice.
  const [mini, setMini] = useState(false)
  useEffect(() => setOpen(false), [path])
  useEffect(() => { try { setMini(localStorage.getItem("mb_shop_menu") === "mini") } catch {} }, [])
  const fold = () => setMini((m) => { try { localStorage.setItem("mb_shop_menu", m ? "full" : "mini") } catch {}; return !m })
  const under = (list: string[]) => list.some((h) => path === h || path.startsWith(h + "/"))
  const menuFor = (small: boolean, foldable: boolean) => {
  const row = (href: string, label: string, k: string, on: boolean) => (
    <Link href={href} title={small ? label : undefined} aria-label={label} className={"flex items-center gap-3 rounded-[12px] py-[10px] text-[13.5px] no-underline transition-colors " + (small ? "justify-center px-0" : "px-3") + " " + (on ? "bg-lxink text-white" : "text-lxsoft hover:bg-white/70 hover:text-lxink")}>
      <Icon k={k} />{!small && label}
    </Link>
  )
  return (
    <>
      <div className={"flex items-start " + (small ? "flex-col items-center gap-4" : "justify-between px-2")}>
        {small
          ? <a href={P} className="font-lux text-[24px] leading-none text-[#B08F56] no-underline" aria-label="marvberry">m</a>
          : <div><a href={P} className="block font-lux text-[23px] leading-none tracking-[.04em] text-[#B08F56] no-underline">marvberry</a><p className="m-0 mt-1.5 text-[9.5px] font-medium uppercase tracking-[.3em] text-[#8a857d]">Shop</p></div>}
        {foldable && <button onClick={fold} aria-label={small ? "Open the menu" : "Fold the menu"} title={small ? "Open the menu" : "Fold the menu"} className="grid h-8 w-8 place-items-center rounded-lg text-lxsoft hover:bg-white/70 hover:text-lxink"><Icon k="fold" /></button>}
      </div>
      <nav className={"flex flex-1 flex-col gap-1 " + (small ? "mt-6" : "mt-8")}>
        {row(P, "Today", "home", path === P)}
        {row(`${P}/orders`, "Shop", "shop", under(SHOP) || path.startsWith(`${P}/discounts`))}
        {/* Discounts belongs to the shop: the curved line says so without words. */}
        {!small && (under(SHOP) || path.startsWith(`${P}/discounts`)) && <div className="relative ml-[22px] pl-[22px]">
          <span aria-hidden className="absolute left-0 top-[-6px] h-[26px] w-4 rounded-bl-[12px] border-b border-l border-[#CFCAC2]" />
          <Link href={`${P}/discounts`} className={"block rounded-[12px] px-3 py-2 text-[13.5px] no-underline " + (path.startsWith(`${P}/discounts`) ? "bg-white text-lxink shadow-[0_2px_8px_rgba(0,0,0,.06)]" : "text-lxsoft hover:text-lxink")}>Discounts</Link>
          <span aria-hidden className="absolute left-0 top-[30px] h-[26px] w-4 rounded-bl-[12px] border-b border-l border-[#CFCAC2]" />
          <a href={`/store/${slug}`} target="_blank" className="block rounded-[12px] px-3 py-2 text-[13.5px] text-lxsoft no-underline hover:text-lxink">View my store ↗</a>
        </div>}
        {row(`${P}/community`, "Community", "community", path.startsWith(`${P}/community`))}
        {row(`${P}/calendar`, "Booking", "booking", under(BOOK))}
        {row(`${P}/page`, "Design", "design", path.startsWith(`${P}/page`))}
      </nav>
      {/* Settings belongs to her account, so it sits down here with it, away from the shop. */}
      <div className="mb-2">{row(`${P}/settings`, "Settings", "settings", path.startsWith(`${P}/settings`))}</div>
      {small ? (
        <div className="flex flex-col items-center gap-3">
          <a href={`/store/${slug}`} target="_blank" title="View your store">{logo ? <img src={logo} alt="" className="h-9 w-9 rounded-[10px] object-cover" /> : <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-lxink font-lux text-sm text-white">{name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("")}</span>}</a>
          <form action="/shop/manage/signout" method="post"><button title="Sign out" aria-label="Sign out" className="grid h-8 w-8 place-items-center text-lxsoft hover:text-lxink"><Icon k="out" /></button></form>
        </div>
      ) : (
      <div className="rounded-[16px] bg-white/70 p-3">
        <div className="flex items-center gap-3">
          {logo ? <img src={logo} alt="" className="h-9 w-9 rounded-[10px] object-cover" /> : <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-lxink font-lux text-sm text-white">{name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("")}</span>}
          <div className="min-w-0 flex-1">
            <p className="m-0 truncate font-lux text-[15px] text-lxink">{name}</p>
            <a href={`/store/${slug}`} target="_blank" className="text-[12px] text-lxsoft">View your store</a>
          </div>
        </div>
        <form action="/shop/manage/signout" method="post" className="mt-3"><button className="flex items-center gap-2 text-[12px] text-lxsoft hover:text-lxink"><Icon k="out" />Sign out</button></form>
      </div>
      )}
    </>
  )
  }
  return (
    <div className="mb-app flex min-h-screen flex-col bg-[#EFEDEA] text-lxink sm:flex-row">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between bg-[#EFEDEA]/90 px-3 backdrop-blur-xl sm:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-black/5">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <p className="truncate font-lux text-[22px] tracking-[.04em] text-[#B08F56]">marvberry</p>
        {/* One tap to her store from anywhere on the phone. */}
        <a href={`/store/${slug}`} target="_blank" className="rounded-full border border-lxink px-3 py-1.5 text-[12px] text-lxink no-underline">View store</a>
      </header>
      <div className={"fixed inset-0 z-50 sm:hidden " + (open ? "pointer-events-auto" : "pointer-events-none")} aria-hidden={!open}>
        <div onClick={() => setOpen(false)} className={"absolute inset-0 bg-black/40 transition-opacity " + (open ? "opacity-100" : "opacity-0")} />
        <aside className={"absolute left-0 top-0 flex h-full w-72 max-w-[85vw] flex-col bg-[#F8F7F5] px-4 py-6 shadow-2xl transition-transform " + (open ? "translate-x-0" : "-translate-x-full")}>{menuFor(false, false)}</aside>
      </div>
      <div className={"sticky top-0 hidden h-screen shrink-0 p-3 transition-[width] duration-200 sm:block " + (mini ? "w-[84px]" : "w-[216px]")}>
        <aside className={"flex h-full flex-col rounded-[20px] bg-[#F8F7F5] py-6 " + (mini ? "px-2.5" : "px-3")}>{menuFor(mini, true)}</aside>
      </div>
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  )
}
