// The page frame from the approved design: the title in a curved folder-tab notch, pill tabs across the top,
// a quieter row of pills under them, then the page itself.
import Link from "next/link"

export type Tab = { href: string; label: string; icon?: string; on?: boolean; count?: number; tone?: "green" | "peach" }

const ICONS: Record<string, React.ReactNode> = {
  orders: <><path d="M3.5 13.5 6 5h12l2.5 8.5V19a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 19z" /><path d="M3.5 13.5H8.5l1.2 2.5h4.6l1.2-2.5h5" /></>,
  products: <><path d="M3.5 12.5 11.5 4.5H20v8.5l-8 8z" /><circle cx="15.5" cy="9" r="1.3" /></>,
  customers: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c0-3.6 3-6 7-6s7 2.4 7 6" /></>,
  page: <><rect x="3.5" y="4" width="17" height="16" rx="2" /><path d="M3.5 9h17M8 13h8" /></>,
  members: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.3c2.1.7 3.5 2.8 3.5 5.7" /></>,
  posts: <><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M3.5 15l4.5-4.5 4 4 3-3 5.5 5.5" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  sessions: <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="m16 10 5-3v10l-5-3" /></>,
  store: <><path d="M4 9.5 5.5 4h13L20 9.5" /><path d="M5.5 12.5V20h13v-7.5" /></>,
  card: <><rect x="3" y="5.5" width="18" height="13" rx="2" /><path d="M3 10h18" /></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3.5 6.5 8.5 6.5 8.5-6.5" /></>,
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9v12h14V9" /></>,
  scissors: <><circle cx="6" cy="6.5" r="2.5" /><circle cx="6" cy="17.5" r="2.5" /><path d="M8 8.2 20 18M8 15.8 20 6" /></>,
  chart: <><path d="M4 20V10M10 20V4M16 20v-7M21 20H3" /></>,
  tag: <><path d="M3.5 12.5 11.5 4.5H20v8.5l-8 8z" /><path d="m9 15 6-6" /></>,
}
export const Ico = ({ k, s = 16 }: { k: string; s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{ICONS[k]}</svg>
)
const badge = (t: Tab) => (t.count ? <em className={"rounded-[7px] px-[7px] py-px text-[11.5px] not-italic text-lxink " + (t.tone === "peach" ? "bg-[#F8D2BE]" : "bg-[#DDF5B5]")}>{t.count}</em> : null)

export default function Frame({ kicker, title, tabs = [], pills = [], action, children }: { kicker: string; title: string; tabs?: Tab[]; pills?: Tab[]; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-h-full p-3 sm:p-4 sm:pl-0">
      <div className="flex min-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-[28px] bg-[#E6E3DE]">
        <div className="flex flex-col gap-3 bg-[#3A3835] sm:flex-row sm:items-start sm:justify-between sm:pr-3.5 sm:pt-3.5">
          <div className="relative rounded-t-[28px] bg-[#E6E3DE] px-7 pb-4 pt-6 sm:mt-0 sm:rounded-tr-[34px] sm:pl-9 sm:pr-14">
            <p className="m-0 text-[11px] font-medium uppercase tracking-[.2em] text-[#8a857d]">{kicker}</p>
            <h1 className="m-0 mt-1 font-lux text-[34px] font-normal leading-tight text-lxink sm:text-[40px]">{title}</h1>
            <span aria-hidden className="absolute bottom-0 right-[-28px] hidden h-7 w-7 sm:block" style={{ background: "radial-gradient(circle at 100% 0, transparent 27px, #E6E3DE 28px)" }} />
          </div>
          {tabs.length > 0 && (
            <nav className="order-first hidden gap-2 overflow-x-auto px-3 pt-3 sm:order-none sm:flex sm:px-1.5 sm:pt-1.5" aria-label={title}>
              {tabs.map((t) => (
                <Link key={t.href} href={t.href} className={"flex shrink-0 items-center gap-2 rounded-full px-5 py-[11px] text-[13.5px] no-underline transition-colors " + (t.on ? "bg-[#F8F7F5] text-lxink" : "bg-[#55524D] text-[#E6E3DE] hover:bg-[#65625C]")}>
                  {t.icon && <Ico k={t.icon} />}{t.label}{badge(t)}
                </Link>
              ))}
            </nav>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-6 px-5 pb-8 pt-5 sm:px-9">
          {(pills.length > 0 || action) && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {pills.map((t) => (
                  <Link key={t.href} href={t.href} className={"flex items-center gap-2 rounded-full px-4 py-[9px] text-[13px] no-underline " + (t.on ? "bg-white text-lxink shadow-[0_2px_8px_rgba(0,0,0,.06)]" : "bg-[#F1EFEC] text-lxsoft hover:text-lxink")}>
                    {t.label}{badge(t)}
                  </Link>
                ))}
              </div>
              {action}
            </div>
          )}
          {children}
        </div>
      </div>
      {/* On a phone the section tabs sit in an app-style bar stuck to the bottom, in reach of her thumb. */}
      {tabs.length > 0 && (
        <nav className="fixed inset-x-0 bottom-0 z-40 flex overflow-x-auto border-t border-[#E3DFD9] bg-[#FBFAF8]/95 px-1 pb-[calc(6px+env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-xl [scrollbar-width:none] sm:hidden" aria-label={title}>
          {tabs.map((t) => (
            <Link key={t.href} href={t.href} className={"relative flex min-w-[64px] flex-1 shrink-0 flex-col items-center gap-1 rounded-xl px-1.5 py-1.5 text-[10.5px] tracking-[.04em] no-underline " + (t.on ? "text-lxink" : "text-[#8a857d]")}>
              {t.icon ? <Ico k={t.icon} s={20} /> : <span className="h-5" />}
              <span className="whitespace-nowrap">{t.label}</span>
              {t.on && <i className="absolute top-0 h-[2px] w-6 rounded-full bg-lxink" />}
              {t.count ? <em className={"absolute right-2 top-0.5 rounded-[7px] px-[5px] text-[10px] not-italic text-lxink " + (t.tone === "peach" ? "bg-[#F8D2BE]" : "bg-[#DDF5B5]")}>{t.count}</em> : null}
            </Link>
          ))}
        </nav>
      )}
      {tabs.length > 0 && <div className="h-20 sm:hidden" aria-hidden />}
    </div>
  )
}

// The premium look: no boxes, just fine lines on the page.
export const flat = "border-y border-[#E3DFD9]"
export const panel = "rounded-[22px] bg-white px-6 py-5 shadow-[0_10px_30px_rgba(31,30,28,.04)] sm:px-7"
export const btn = "inline-flex items-center rounded-full bg-lxink px-5 py-2.5 text-[13.5px] text-white no-underline"
export const hint = "m-0 text-[13.5px] text-lxsoft"
