// Design Studio: a store page made of sections, each with its own words and photos, in one vibe.
// Saved on the store's page settings as JSON under "studio", so no new table is needed.

export type Vibe = "editorial" | "cinematic" | "minimalist"
export type SectionType = "hero" | "words" | "split" | "products" | "services" | "gallery" | "quote" | "closing"
// c: her own colours for this section (background and words); none means the vibe's.
export type Section = { id: string; type: SectionType; hidden?: boolean; f: Record<string, string>; c?: { bg: string; ink: string }; m?: Motion; h?: number; mh?: number; mhidden?: boolean } // mh, mhidden: phone-only height and hiding // h: her chosen height, as a share of the page's width, so it scales on every screen
// The menu across the top: its colours, a frosted-glass look, and whether it floats over the opening photo
// until she scrolls past it, then stays at the top as a bar.
export type Menu = { bg: string; ink: string; frost: boolean; over: boolean; book?: string; shop?: string; members?: string; title?: string; hide?: string } // book/shop/members: her own words for the menu links
// How sections come in as people scroll.
export type Motion = "none" | "slide" | "rise" | "fade"
export const MOTIONS: { key: Motion; label: string }[] = [{ key: "slide", label: "Slide in" }, { key: "rise", label: "Rise up" }, { key: "fade", label: "Fade in" }, { key: "none", label: "Still" }]
// Her fonts, from Google Fonts: one for titles, one for everything else. None means the vibe's own.
export type Fonts = { head?: string; body?: string }
export const HEAD_FONTS = ["Cormorant Garamond", "Playfair Display", "Bodoni Moda", "DM Serif Display", "Libre Caslon Display", "Italiana", "Marcellus", "Cinzel", "Fraunces", "Gloock", "Josefin Sans", "Syne"]
export const BODY_FONTS = ["Jost", "Inter", "DM Sans", "Manrope", "Work Sans", "Karla", "Lato", "Montserrat", "Nunito Sans", "EB Garamond", "Lora", "Figtree"]
export const fontName = (v: unknown) => (typeof v === "string" && /^[A-Za-z0-9 ]{2,40}$/.test(v.trim()) ? v.trim() : undefined)
export const googleFontsUrl = (f?: Fonts) => {
  const fam = [...new Set([f?.head, f?.body].filter(Boolean) as string[])]
  return fam.length ? `https://fonts.googleapis.com/css2?${fam.map((n) => `family=${n.replace(/ /g, "+")}:wght@300;400;500;600`).join("&")}&display=swap` : null
}
// The footer: a line, how to reach her, and its own colours if she wants.
export type Foot = { line?: string; ig?: string; email?: string; phone?: string; bg?: string; ink?: string }
// Where a button goes: book, shop, members, one service (svc:<id>), one group of services (cat:<group>), or any web address (url:https://...).
export function cleanLink(v: string) {
  if (["book", "shop", "members"].includes(v)) return v
  if (/^svc:[0-9a-f-]{8,40}$/i.test(v)) return v
  if (/^cat:[^\n<>"]{1,60}$/.test(v)) return v
  if (/^url:https?:\/\/[^\s"<>]{3,500}$/i.test(v)) return v
  return ""
}
// Shapes: how round her buttons and photo corners are.
export type Shape = { btn?: "square" | "soft" | "pill"; img?: "square" | "soft" | "round" }
export const BTN_R = { square: "0px", soft: "10px", pill: "999px" } as const
export const IMG_R = { square: "0px", soft: "14px", round: "28px" } as const
// Layouts: each kind of section can be shown more than one way, whatever the page's vibe.
export const VIEWS: Partial<Record<SectionType, [string, string][]>> = {
  services: [["list", "A clean list"], ["split", "Side by side"], ["accordion", "Accordion"], ["stack", "Stacked as you scroll"]],
  split: [["left", "Photo on the left"], ["right", "Photo on the right"], ["story", "Photo story (moves as you scroll)"]],
  words: [["left", "Lined up on the left"], ["center", "Centred"]],
  products: [["grid", "Four across"], ["wide", "Two large"]],
}
export type Studio = { vibe: Vibe; sections: Section[]; menu?: Menu; motion?: Motion; fonts?: Fonts; foot?: Foot; shape?: Shape }
const cleanShape = (x: Partial<Shape> | undefined): Shape | undefined => (x && typeof x === "object" ? { ...(x.btn && x.btn in BTN_R ? { btn: x.btn } : {}), ...(x.img && x.img in IMG_R ? { img: x.img } : {}) } : undefined)
export function cleanFoot(f: Partial<Foot> | undefined): Foot | undefined {
  if (!f || typeof f !== "object") return undefined
  const t = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : undefined)
  const c = (v: unknown) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : undefined)
  return { line: t(f.line, 300), ig: t(f.ig, 60)?.replace(/^@/, ""), email: t(f.email, 120), phone: t(f.phone, 40), bg: c(f.bg), ink: c(f.ink) }
}
export const MENU_DEFAULT: Record<Vibe, Menu> = {
  editorial: { bg: "#FFFFFF", ink: "#22201D", frost: false, over: false },
  cinematic: { bg: "#141312", ink: "#F3EFE8", frost: true, over: true },
  minimalist: { bg: "#FFFFFF", ink: "#1A1A1A", frost: false, over: false },
}
export const menuOf = (s: Studio): Menu => ({ ...MENU_DEFAULT[s.vibe], ...(s.menu ?? {}) })
export const LINKS = [["", "Where it fits best"], ["book", "Book"], ["shop", "Shop"], ["members", "Members"]] as const

export const VIBES: { key: Vibe; label: string; line: string }[] = [
  { key: "editorial", label: "Editorial", line: "Like a magazine: soft colours, elegant type, lots of air." },
  { key: "cinematic", label: "Cinematic", line: "Big photos, dark and dramatic, like a film poster." },
  { key: "minimalist", label: "Minimalist", line: "Clean and quiet: white space and simple lines." },
]

// Every kind of section an owner can add, with its starting words.
export const SECTIONS: Record<SectionType, { label: string; start: (name: string) => Record<string, string> }> = {
  hero: { label: "Opening", start: (name) => ({ kicker: "Welcome", title: name, line: "A short line about what you offer and who it's for.", button: "Shop now", link: "", photo: "" }) },
  words: { label: "A few words", start: () => ({ kicker: "About", title: "Why we do this", body: "Tell people your story in a few sentences. What you make, why it matters, and who it's for." }) },
  split: { label: "Photo and words", start: () => ({ kicker: "", title: "Something worth knowing", body: "Use this space to share a product, a service or a moment.", button: "Learn more", link: "", photo: "", photo2: "", title2: "", body2: "", photo3: "", title3: "", body3: "" }) },
  products: { label: "Your products", start: () => ({ kicker: "Shop", title: "Our favourites" }) },
  gallery: { label: "Photo slider", start: () => ({ kicker: "", title: "", photo1: "", photo2: "", photo3: "", photo4: "", photo5: "", photo6: "", photo7: "", photo8: "" }) },
  services: { label: "Your services", start: () => ({ kicker: "Book", title: "Services", body: "Every service, what it includes and how long it takes. Pick one to see open times.", button: "See all and book" }) },
  quote: { label: "A quote", start: () => ({ quote: "A kind word from a customer, or a line you live by.", by: "Their name" }) },
  closing: { label: "Closing", start: () => ({ title: "Come in, take a look.", button: "Visit the shop", link: "" }) },
}

// The words an owner sees on each editable field.
export const FIELD_LABELS: Record<string, string> = { kicker: "small word", title: "title", line: "line", body: "text", button: "button", quote: "quote", by: "name" }

const id = () => Math.random().toString(36).slice(2, 9)
export const newSection = (type: SectionType, name: string): Section => ({ id: id(), type, f: SECTIONS[type].start(name) })

export function defaultStudio(name: string): Studio {
  return { vibe: "editorial", sections: (["hero", "words", "products", "split", "quote", "closing"] as SectionType[]).map((t) => newSection(t, name)) }
}

export function readStudio(page: Record<string, string> | null | undefined, name: string): Studio {
  try {
    const s = JSON.parse(page?.studio ?? "") as Studio
    if (s && Array.isArray(s.sections) && VIBES.some((v) => v.key === s.vibe)) return { vibe: s.vibe, ...(s.menu ? { menu: cleanMenu(s.menu) } : {}), ...(MOTIONS.some((m) => m.key === s.motion) ? { motion: s.motion } : {}), ...(s.fonts ? { fonts: { head: fontName(s.fonts.head), body: fontName(s.fonts.body) } } : {}), ...(s.foot ? { foot: cleanFoot(s.foot) } : {}), ...(s.shape ? { shape: cleanShape(s.shape) } : {}), sections: s.sections.filter((x) => x && x.type in SECTIONS).map((x) => ({ ...x, f: { ...SECTIONS[x.type].start(name), ...(x.f ?? {}) } })) }
  } catch {}
  return defaultStudio(name)
}

// Clean what comes back from the editor before it's saved.
export function cleanStudio(raw: unknown, name: string): Studio {
  const s = (raw ?? {}) as Partial<Studio>
  const vibe = VIBES.some((v) => v.key === s.vibe) ? (s.vibe as Vibe) : "editorial"
  const sections = (Array.isArray(s.sections) ? s.sections : []).slice(0, 30).filter((x) => x && (x.type as string) in SECTIONS).map((x) => {
    const f: Record<string, string> = {}
    for (const k of Object.keys(SECTIONS[x.type].start(name))) {
      const v = (x.f ?? {})[k]
      if (typeof v === "string") f[k] = /^photo\d?$/.test(k) ? (/^https:\/\//.test(v) || v.startsWith("/") ? v.slice(0, 600) : "") : k === "link" ? cleanLink(v) : v.replace(/⠿\s*/g, "").replace(/\u00A0/g, " ").slice(0, 1500)
      // Where the photo sits in its frame, on a computer and on a phone, kept apart.
      for (const p of [`${k}_pos`, `${k}_mpos`]) if (/^photo\d?$/.test(k) && typeof x.f?.[p] === "string" && /^\d{1,3}% \d{1,3}%$/.test(x.f[p])) f[p] = x.f[p]
      if (/^photo\d?$/.test(k) && ["zoom", "drift", "water"].includes(x.f?.[`${k}_fx`])) f[`${k}_fx`] = x.f[`${k}_fx`]
      // A photo spot she removed stays removed.
      if (/^photo\d?$/.test(k) && x.f?.[`${k}_off`] === "1") f[`${k}_off`] = "1"
      if (/^photo\d?$/.test(k) && /^\d{1,2}$/.test(x.f?.[`${k}_dim`] ?? "") && +x.f[`${k}_dim`] <= 70) f[`${k}_dim`] = x.f[`${k}_dim`]
      if (/^photo\d?$/.test(k) && ["cine", "warm", "mono"].includes(x.f?.[`${k}_tone`])) f[`${k}_tone`] = x.f[`${k}_tone`]
      // How big the photo sits in its frame (100 to 250), on a computer and on a phone.
      for (const p of [`${k}_zoom`, `${k}_mzoom`]) if (/^photo\d?$/.test(k) && typeof x.f?.[p] === "string" && /^\d{3}$/.test(x.f[p]) && +x.f[p] >= 100 && +x.f[p] <= 250) f[p] = x.f[p]
      // How wide a line of words runs, as a share of the page, on a computer and on a phone.
      for (const p of [`${k}_al`, `${k}_mal`]) if (!/^photo\d?$|^link$/.test(k) && ["left", "center", "right"].includes(x.f?.[p])) f[p] = x.f[p]
      for (const p of [`${k}_fs`, `${k}_mfs`]) if (!/^photo\d?$|^link$/.test(k) && typeof x.f?.[p] === "string" && /^\d{2,3}$/.test(x.f[p]) && +x.f[p] >= 40 && +x.f[p] <= 250) f[p] = x.f[p]
      for (const p of [`${k}_w`, `${k}_mw`]) if (!/^photo\d?$|^link$/.test(k) && typeof x.f?.[p] === "string" && /^\d{1,3}(\.\d)?$/.test(x.f[p]) && +x.f[p] <= 250) f[p] = x.f[p]
      if (x.type === "split" && k === "photo" && x.f?.morder === "words") f.morder = "words"
      if (x.type === "services" && k === Object.keys(SECTIONS[x.type].start(name))[0] && typeof x.f?.hide_groups === "string") f.hide_groups = x.f.hide_groups.slice(0, 600)
      if (k === Object.keys(SECTIONS[x.type].start(name))[0] && typeof x.f?.view === "string" && VIEWS[x.type as SectionType]?.some(([v]) => v === x.f.view)) f.view = x.f.view
      // Where she dragged these words to, as a nudge from their place, in shares of the page's width.
      // Its own colour, for one line of words. The _m versions are what she set on the phone, kept apart from the computer.
      for (const p of [`${k}_xy`, `${k}_mxy`]) if (typeof x.f?.[p] === "string" && /^-?\d{1,2}(\.\d)?,-?\d{1,3}(\.\d)?$/.test(x.f[p])) f[p] = x.f[p]
      for (const p of [`${k}_ink`, `${k}_mink`, `${k}_bg`]) if (typeof x.f?.[p] === "string" && /^#[0-9a-fA-F]{6}$/.test(x.f[p])) f[p] = x.f[p]
      if (!/^photo\d?$|^link$/.test(k) && typeof x.f?.[`${k}_m`] === "string") f[`${k}_m`] = x.f[`${k}_m`].replace(/⠿\s*/g, "").slice(0, 1500)
    }
    return { id: String(x.id ?? id()).slice(0, 20), type: x.type, ...(x.hidden ? { hidden: true } : {}), ...(x.c ? { c: { bg: hex(x.c.bg, "#F6F3EE"), ink: hex(x.c.ink, "#22201D") } } : {}), ...((["none", "slide", "rise", "fade"] as unknown[]).includes(x.m) ? { m: x.m as Motion } : {}), ...(typeof x.h === "number" && x.h >= 8 && x.h <= 300 ? { h: Math.round(x.h * 10) / 10 } : {}), ...(typeof x.mh === "number" && x.mh >= 8 && x.mh <= 600 ? { mh: Math.round(x.mh * 10) / 10 } : {}), ...(x.mhidden ? { mhidden: true } : {}), f }
  })
  return { vibe, sections, ...(s.menu ? { menu: cleanMenu(s.menu) } : {}), ...(MOTIONS.some((m) => m.key === s.motion) ? { motion: s.motion } : {}), ...(s.fonts ? { fonts: { head: fontName(s.fonts.head), body: fontName(s.fonts.body) } } : {}), ...(s.foot ? { foot: cleanFoot(s.foot) } : {}), ...(s.shape ? { shape: cleanShape(s.shape) } : {}) }
}

const hex = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d)
function cleanMenu(m: Partial<Menu>): Menu {
  const w = (v: unknown) => (typeof v === "string" && v.trim() ? v.replace(/\s+/g, " ").trim().slice(0, 24) : undefined)
  return { bg: hex(m.bg, "#FFFFFF"), ink: hex(m.ink, "#22201D"), frost: !!m.frost, over: !!m.over, ...(w(m.book) ? { book: w(m.book) } : {}), ...(w(m.shop) ? { shop: w(m.shop) } : {}), ...(w(m.members) ? { members: w(m.members) } : {}), ...(typeof m.hide === "string" && m.hide ? { hide: m.hide.split(",").filter((x) => ["booking", "shop", "community"].includes(x)).join(",") } : {}), ...(typeof m.title === "string" && m.title.trim() ? { title: m.title.replace(/\s+/g, " ").trim().slice(0, 60) } : {}) }
}
