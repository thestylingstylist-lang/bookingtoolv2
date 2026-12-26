// Design Studio: a store page made of sections, each with its own words and photos, in one vibe.
// Saved on the store's page settings as JSON under "studio", so no new table is needed.

export type Vibe = "editorial" | "cinematic" | "minimalist"
export type SectionType = "hero" | "words" | "split" | "products" | "services" | "quote" | "closing"
// c: her own colours for this section (background and words); none means the vibe's.
export type Section = { id: string; type: SectionType; hidden?: boolean; f: Record<string, string>; c?: { bg: string; ink: string } }
// The menu across the top: its colours, a frosted-glass look, and whether it floats over the opening photo
// until she scrolls past it, then stays at the top as a bar.
export type Menu = { bg: string; ink: string; frost: boolean; over: boolean }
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
export type Studio = { vibe: Vibe; sections: Section[]; menu?: Menu; motion?: Motion; fonts?: Fonts }
export const MENU_DEFAULT: Record<Vibe, Menu> = {
  editorial: { bg: "#F6F3EE", ink: "#22201D", frost: false, over: false },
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
  split: { label: "Photo and words", start: () => ({ kicker: "", title: "Something worth knowing", body: "Use this space to share a product, a service or a moment.", button: "Learn more", link: "", photo: "" }) },
  products: { label: "Your products", start: () => ({ kicker: "Shop", title: "Our favourites" }) },
  services: { label: "Your services", start: () => ({ kicker: "Book", title: "Services", button: "See all and book" }) },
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
    if (s && Array.isArray(s.sections) && VIBES.some((v) => v.key === s.vibe)) return { vibe: s.vibe, ...(s.menu ? { menu: cleanMenu(s.menu) } : {}), ...(MOTIONS.some((m) => m.key === s.motion) ? { motion: s.motion } : {}), ...(s.fonts ? { fonts: { head: fontName(s.fonts.head), body: fontName(s.fonts.body) } } : {}), sections: s.sections.filter((x) => x && x.type in SECTIONS).map((x) => ({ ...x, f: { ...SECTIONS[x.type].start(name), ...(x.f ?? {}) } })) }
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
      if (typeof v === "string") f[k] = k === "photo" ? (/^https:\/\//.test(v) || v.startsWith("/") ? v.slice(0, 600) : "") : k === "link" ? (["book", "shop", "members"].includes(v) ? v : "") : v.slice(0, 1500)
    }
    return { id: String(x.id ?? id()).slice(0, 20), type: x.type, ...(x.hidden ? { hidden: true } : {}), ...(x.c ? { c: { bg: hex(x.c.bg, "#F6F3EE"), ink: hex(x.c.ink, "#22201D") } } : {}), f }
  })
  return { vibe, sections, ...(s.menu ? { menu: cleanMenu(s.menu) } : {}), ...(MOTIONS.some((m) => m.key === s.motion) ? { motion: s.motion } : {}), ...(s.fonts ? { fonts: { head: fontName(s.fonts.head), body: fontName(s.fonts.body) } } : {}) }
}

const hex = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d)
function cleanMenu(m: Partial<Menu>): Menu {
  return { bg: hex(m.bg, "#F6F3EE"), ink: hex(m.ink, "#22201D"), frost: !!m.frost, over: !!m.over }
}
