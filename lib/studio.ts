// Design Studio: a store page made of sections, each with its own words and photos, in one vibe.
// Saved on the store's page settings as JSON under "studio", so no new table is needed.

export type Vibe = "editorial" | "cinematic" | "minimalist"
export type SectionType = "hero" | "words" | "split" | "products" | "quote" | "closing"
export type Section = { id: string; type: SectionType; hidden?: boolean; f: Record<string, string> }
export type Studio = { vibe: Vibe; sections: Section[] }

export const VIBES: { key: Vibe; label: string; line: string }[] = [
  { key: "editorial", label: "Editorial", line: "Like a magazine: soft colours, elegant type, lots of air." },
  { key: "cinematic", label: "Cinematic", line: "Big photos, dark and dramatic, like a film poster." },
  { key: "minimalist", label: "Minimalist", line: "Clean and quiet: white space and simple lines." },
]

// Every kind of section an owner can add, with its starting words.
export const SECTIONS: Record<SectionType, { label: string; start: (name: string) => Record<string, string> }> = {
  hero: { label: "Opening", start: (name) => ({ kicker: "Welcome", title: name, line: "A short line about what you offer and who it's for.", button: "Shop now", photo: "" }) },
  words: { label: "A few words", start: () => ({ kicker: "About", title: "Why we do this", body: "Tell people your story in a few sentences. What you make, why it matters, and who it's for." }) },
  split: { label: "Photo and words", start: () => ({ kicker: "", title: "Something worth knowing", body: "Use this space to share a product, a service or a moment.", button: "Learn more", photo: "" }) },
  products: { label: "Your products", start: () => ({ kicker: "Shop", title: "Our favourites" }) },
  quote: { label: "A quote", start: () => ({ quote: "A kind word from a customer, or a line you live by.", by: "Their name" }) },
  closing: { label: "Closing", start: () => ({ title: "Come in, take a look.", button: "Visit the shop" }) },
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
    if (s && Array.isArray(s.sections) && VIBES.some((v) => v.key === s.vibe)) return { vibe: s.vibe, sections: s.sections.filter((x) => x && x.type in SECTIONS).map((x) => ({ ...x, f: { ...SECTIONS[x.type].start(name), ...(x.f ?? {}) } })) }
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
      if (typeof v === "string") f[k] = k === "photo" ? (/^https:\/\//.test(v) || v.startsWith("/") ? v.slice(0, 600) : "") : v.slice(0, 1500)
    }
    return { id: String(x.id ?? id()).slice(0, 20), type: x.type, ...(x.hidden ? { hidden: true } : {}), f }
  })
  return { vibe, sections }
}
