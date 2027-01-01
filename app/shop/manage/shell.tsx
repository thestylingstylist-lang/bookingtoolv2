"use client"
import Help from "./help"
import ShopFeedback from "./feedback"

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
const BOOK = ["/booking", "/calendar", "/sessions", "/clients", "/services", "/team", "/insights"].map((x) => P + x)

export default function ShopShell({ name, slug, logo, parts = ["shop", "community", "booking"], stores = 0, children }: { name: string; slug: string; logo: string | null; parts?: string[]; stores?: number; children: React.ReactNode }) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const [help, setHelp] = useState(false)
  // A link in a Marvberry email (/shop/open?to=help or feedback) opens Support or Feedback, even after signing in.
  useEffect(() => {
    const c = document.cookie.match(/(?:^|; )mb_open=(help|feedback)/)?.[1]
    if (c) document.cookie = "mb_open=; path=/; max-age=0"
    if (c === "help" || new URLSearchParams(location.search).get("help") === "1") setHelp(true)
    if (c === "feedback") window.dispatchEvent(new Event("mb-feedback"))
  }, [])
  // The menu on a laptop or desktop can be folded down to icons; it remembers her choice.
  const [mini, setMini] = useState(false)
  useEffect(() => setOpen(false), [path])
  useEffect(() => { try { setMini(localStorage.getItem("mb_shop_menu") === "mini") } catch {} }, [])
  const fold = () => setMini((m) => { try { localStorage.setItem("mb_shop_menu", m ? "full" : "mini") } catch {}; return !m })
  const under = (list: string[]) => list.some((h) => path === h || path.startsWith(h + "/"))
  const menuFor = (small: boolean, foldable: boolean) => {
  const row = (href: string, label: string, k: string, on: boolean) => (
    <Link href={href} title={small ? label : undefined} aria-label={label} className={small
      ? "flex h-10 w-10 items-center justify-center rounded-lg no-underline transition-colors " + (on ? "bg-lxink text-white shadow-sm" : "text-lxink/60 hover:bg-white/70 hover:text-lxink")
      : "relative flex items-center gap-3 rounded-[2px] px-3 py-2 text-[13.5px] no-underline transition-colors " + (on ? "bg-white text-lxink before:absolute before:inset-y-1.5 before:left-0 before:w-px before:bg-lxgold" : "text-lxink/60 hover:bg-white/60 hover:text-lxink")}>
      <Icon k={k} />{!small && label}
    </Link>
  )
  return (
    <>
      <div className={"flex items-start " + (small ? "flex-col items-center gap-4" : "justify-between px-2")}>
        {small
          ? <a href={P} className="font-lux text-[22px] italic leading-none text-lxgold no-underline" aria-label="marvberry">mb</a>
          : <div className="min-w-0"><a href={P} className="block font-lux text-[26px] leading-none tracking-[.04em] text-lxgold no-underline">marvberry</a><div className="mt-5 border-t border-[rgba(194,164,107,.45)] pt-4"><p className="m-0 truncate font-lux text-[17px] font-medium leading-tight text-lxink">{name}</p>{stores > 0 && <Link href={`${P}/stores`} className={"mt-1.5 inline-block text-[12.5px] no-underline " + (path.startsWith(`${P}/stores`) ? "text-lxink" : "text-lxsoft hover:text-lxink")}>{stores > 1 ? `Switch store · ${stores}` : "Your stores"}</Link>}</div></div>}
        {foldable && <button onClick={fold} aria-label={small ? "Open the menu" : "Fold the menu"} title={small ? "Open the menu" : "Fold the menu"} className="grid h-8 w-8 place-items-center rounded-lg text-lxsoft hover:bg-white/70 hover:text-lxink"><Icon k="fold" /></button>}
      </div>
      <nav className={"flex flex-1 flex-col " + (small ? "mt-8 items-center gap-3" : "mt-8 gap-1")}>
        {row(P, "Today", "home", path === P)}
        {parts.includes("shop") && row(`${P}/orders`, "Shop", "shop", under(SHOP) || path.startsWith(`${P}/discounts`))}
        {/* Discounts belongs to the shop: the curved line says so without words. */}
        {!small && parts.includes("shop") && (under(SHOP) || path.startsWith(`${P}/discounts`)) && <div className="relative ml-[22px] pl-[22px]">
          <span aria-hidden className="absolute left-0 top-[-6px] h-[26px] w-4 rounded-bl-[12px] border-b border-l border-[#CFCAC2]" />
          <Link href={`${P}/discounts`} className={"block rounded-[12px] px-3 py-2 text-[13.5px] no-underline " + (path.startsWith(`${P}/discounts`) ? "bg-white text-lxink shadow-[0_2px_8px_rgba(0,0,0,.06)]" : "text-lxsoft hover:text-lxink")}>Discounts</Link>
          <span aria-hidden className="absolute left-0 top-[30px] h-[26px] w-4 rounded-bl-[12px] border-b border-l border-[#CFCAC2]" />
          <a href={`/store/${slug}`} target="_blank" className="block rounded-[12px] px-3 py-2 text-[13.5px] text-lxsoft no-underline hover:text-lxink">View my store ↗</a>
        </div>}
        {parts.includes("community") && row(`${P}/community`, "Community", "community", path.startsWith(`${P}/community`))}
        {parts.includes("booking") && row(`${P}/booking`, "Booking", "booking", under(BOOK))}
        {row(`${P}/page`, "Design", "design", path.startsWith(`${P}/page`))}
      </nav>
      {small ? (
        <div className="flex flex-col items-center gap-3">
          {row(`${P}/settings`, "Settings", "settings", path.startsWith(`${P}/settings`))}
          <ShopFeedback collapsed />
          <button type="button" data-help onClick={() => setHelp(true)} title="Need help?" aria-label="Need help?"><img src="/support-avatar.jpg" alt="" className="h-9 w-9 rounded-full object-cover" /></button>
          <form action="/shop/manage/signout" method="post"><button title="Sign out" aria-label="Sign out" className="grid h-8 w-8 place-items-center text-lxink/45 hover:text-lxink"><Icon k="out" /></button></form>
        </div>
      ) : (
      // Settings, then Send feedback, then "Need help?" to reach us, then sign out.
      <div>
        <div className="mb-5">{row(`${P}/settings`, "Settings", "settings", path.startsWith(`${P}/settings`))}<div className="mt-1"><ShopFeedback /></div></div>
        <button type="button" data-help onClick={() => setHelp(true)} className="mb-5 flex w-full items-center gap-3 rounded-full border border-[rgba(194,164,107,.45)] bg-white/60 p-1.5 pr-5 text-left transition-colors hover:bg-white">
          <img src="/support-avatar.jpg" alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
          <span className="font-lux text-[17px] text-lxink">Need help?</span>
        </button>
        <form action="/shop/manage/signout" method="post" className="px-3"><button className="whitespace-nowrap text-xs text-lxink/45 underline underline-offset-2 hover:text-lxink">Sign out</button></form>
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
        <aside className={"absolute left-0 top-0 flex h-full w-72 max-w-[85vw] flex-col bg-lxbg px-4 py-6 shadow-2xl transition-transform " + (open ? "translate-x-0" : "-translate-x-full")}>{menuFor(false, false)}</aside>
      </div>
      {/* Same rail as the realtor menu: full height, the page's own colour, a thin gold edge. */}
      <aside className={"sticky top-0 z-40 hidden h-screen shrink-0 flex-col border-r border-[rgba(194,164,107,.45)] bg-lxbg py-6 text-lxink transition-[width] duration-200 sm:flex " + (mini ? "w-16 items-center px-2" : "w-56 px-4")}>{menuFor(mini, true)}</aside>
      <main className="min-w-0 flex-1">{children}</main>
      <Help open={help} setOpen={setHelp} />
    </div>
  )
}
