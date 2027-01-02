// Design Studio templates: ready-made pages an owner can start from. Built-in ones live here;
// the Marvberry team can save any finished store page as a new one from the admin.
import { createAdminClient } from "@/lib/supabase/admin"
import { newSection, cleanStudio, type Studio, type SectionType } from "@/lib/studio"

export type Template = { id: string; name: string; kind: string; studio: Studio; from?: string | null; published?: boolean; replaces?: string | null }
export const KINDS: [string, string][] = [["beauty", "Beauty and wellness"], ["hair", "Hair care"], ["coach", "Coaching and services"], ["shop", "Shop"], ["ministry", "Ministry and community"]]

const build = (vibe: Studio["vibe"], types: SectionType[], f: Partial<Record<SectionType, Record<string, string>>>, extra: Partial<Studio> = {}): Studio => ({
  vibe, ...extra, sections: types.map((t) => { const s = newSection(t, "{name}"); return { ...s, f: { ...s.f, ...(f[t] ?? {}) } } }),
})

// Sample photos, so a template looks like a finished site. Her own photos replace them.
const A = "/login-bg.jpg", B = "/brand/room.jpg", C = "/marvberry/254c89dcdc19b7f617306f5695940e0f.jpg", D = "/marvberry/7279af0e4e6dc32b2128ac996777baaa.jpg"
const withPhotos = (st: Studio, ph: string[]): Studio => ({ ...st, sections: st.sections.map((s, i) => { const f = { ...s.f }; if ("photo" in f && !f.photo) f.photo = ph[i % ph.length]; for (let k = 1; k <= 8; k++) if (`photo${k}` in f && !f[`photo${k}`]) f[`photo${k}`] = ph[(k - 1) % ph.length]; return { ...s, f } }) })
const PHOTOS: Record<string, string[]> = { "b-salon": [A, B, A, B, C, D], "b-studio": [C, D, B, A], "c-coach": [B, D, C, A], "m-gather": [D, C, A, B], "s-shop": [A, B, C, D] }

const RAW: Template[] = [
  { id: "b-salon", name: "The Salon", kind: "beauty", studio: build("cinematic", ["hero", "services", "split", "gallery", "quote", "closing"], {
    hero: { kicker: "Welcome", line: "Treatments that leave you feeling like yourself, only more.", button: "Book now", link: "book" },
    services: { kicker: "Treatments", title: "The menu", view: "accordion" },
    split: { kicker: "Our studio", title: "A quiet place to be looked after", body: "Tell clients what it feels like to walk in. The care, the calm, the little details.", button: "Book a visit", link: "book" },
    quote: { quote: "I left feeling brand new. I've already booked my next visit.", by: "A happy client" },
    closing: { title: "Your time. Your glow.", button: "Book now", link: "book" },
  }, { shape: { btn: "pill", img: "soft" }, motion: "rise" }) },
  { id: "b-studio", name: "The Studio", kind: "beauty", studio: build("editorial", ["hero", "words", "services", "split", "closing"], {
    hero: { kicker: "Beauty studio", line: "By appointment. Made for you.", button: "Book now", link: "book" },
    words: { kicker: "About", title: "Hello, I'm glad you're here", body: "Share who you are, what you're known for, and what clients can expect." },
    services: { kicker: "Book", title: "Services", view: "stack" },
    closing: { title: "Ready when you are.", button: "See open times", link: "book" },
  }) },
  { id: "c-coach", name: "The Practice", kind: "coach", studio: build("minimalist", ["hero", "words", "services", "quote", "closing"], {
    hero: { kicker: "Coaching", line: "Clear next steps, and someone in your corner.", button: "Book a session", link: "book" },
    words: { kicker: "How I work", title: "One conversation at a time", body: "Describe who you help, what changes for them, and how a session works." },
    services: { kicker: "Sessions", title: "Ways to work together", view: "split" },
    closing: { title: "Let's begin.", button: "Book a session", link: "book" },
  }) },
  { id: "m-gather", name: "The Gathering", kind: "ministry", studio: build("editorial", ["hero", "words", "split", "quote", "closing"], {
    hero: { kicker: "Welcome", line: "A place to grow, together.", button: "Join us", link: "members" },
    words: { kicker: "Who we are", title: "You belong here", body: "Share what your community is about, who it's for, and what members receive." },
    split: { kicker: "Members", title: "Live sessions, resources and each other", body: "Tell people what happens inside: gatherings, teachings, encouragement.", button: "Become a member", link: "members" },
    quote: { quote: "This community changed how I show up every week.", by: "A member" },
    closing: { title: "Come as you are.", button: "Join us", link: "members" },
  }) },
  { id: "s-shop", name: "The Boutique", kind: "shop", studio: build("editorial", ["hero", "products", "split", "quote", "closing"], {
    hero: { button: "Shop now", link: "shop" },
    closing: { title: "Find something you love.", button: "Visit the shop", link: "shop" },
  }) },
]

// Built-in templates, minus any the team has upgraded: a saved template in the gallery that takes one's place.
export const withUpgrades = (saved: Template[]) => BUILT_IN.filter((b) => !saved.some((t) => t.replaces === b.id && t.published !== false))
export const BUILT_IN: Template[] = RAW.map((t) => ({ ...t, studio: withPhotos(t.studio, PHOTOS[t.id] ?? [A, B, C, D]) }))

export async function savedTemplates(all = false): Promise<Template[]> {
  try {
    // Owners only see templates the team has put in the gallery; the team sees everything.
    const pick = (cols: string) => { let q = createAdminClient().from("studio_templates").select(cols).order("created_at", { ascending: false }).limit(200); if (!all) q = q.neq("published", false); return q }
    let first = await pick("id,name,kind,studio,from_store,published,replaces")
    if (first.error) first = await pick("id,name,kind,studio,from_store,published")
    let data: unknown[] | null = first.data as unknown[] | null
    if (first.error) data = (await createAdminClient().from("studio_templates").select("id,name,kind,studio,from_store").order("created_at", { ascending: false }).limit(100)).data
    return ((data ?? []) as { id: string; name: string; kind: string; studio: Studio; from_store: string | null; published?: boolean; replaces?: string | null }[]).map((t) => ({ id: t.id, name: t.name, kind: t.kind, studio: t.studio, from: t.from_store, published: t.published !== false, replaces: t.replaces ?? null }))
  } catch { return [] }
}

// A finished page made ready to share: her photos come out (they're hers), and her store's name becomes a placeholder.
export function toTemplate(studio: Studio, storeName: string): Studio {
  const s = cleanStudio(JSON.parse(JSON.stringify(studio).split(storeName).join("{name}")), "{name}")
  const keep = (k: string, v: string): [string, string] | null => {
    if (/^photo\d?$/.test(k)) return [k, ""]
    if (/^photo\d?_(pos|mpos)$/.test(k) || k === "hide_groups") return null
    if (k === "link" && /^(svc|cat):/.test(v)) return [k, "book"]
    return [k, v]
  }
  return { ...s, sections: s.sections.map((x) => ({ ...x, f: Object.fromEntries(Object.entries(x.f).map(([k, v]) => keep(k, v)).filter((e): e is [string, string] => !!e)) })) }
}

// What a template needs on the account: services sections need Booking, product sections need Shop,
// and buttons that go to a part need that part. When an owner upgrades, the templates for it appear on their own.
const PART_OF: Record<string, string> = { book: "booking", shop: "shop", members: "community" }
export function needs(t: Studio): string[] {
  const n = new Set<string>()
  for (const s of t.sections) {
    if (s.type === "services") n.add("booking")
    if (s.type === "products") n.add("shop")
    const l = s.f.link ?? ""
    if (PART_OF[l]) n.add(PART_OF[l])
    if (/^(svc|cat):/.test(l)) n.add("booking")
  }
  return [...n]
}
export const fits = (t: Studio, parts: string[]) => needs(t).every((p) => parts.includes(p))

// The template, filled in for this owner.
// team: the team editing the template itself keeps its own site name and hidden links; owners get theirs.
export function forStore(t: Studio, name: string, team = false): Studio {
  // A name typed on the template is only for showing it off; each store shows its own name.
  const s = JSON.parse(JSON.stringify(t).split("{name}").join(name.replace(/["\\]/g, ""))) as Studio
  if (s.menu && !team) { delete s.menu.title; delete s.menu.hide }
  return s
}

// Sample services the team sees while making a template, matched to what the template is for.
// Every one shows a non-refundable deposit, so owners can see how theirs will look.
const HAIR = [
  { id: "h1", name: "Silk Press", category: "Hair", time: "2 hr", price: "$95", deposit: "$25", desc: "Silky, flowing hair with a focus on moisture and heat protection." },
  { id: "h2", name: "Wash & Style", category: "Hair", time: "1 hr 30 min", price: "$75", deposit: "$20", desc: "A nourishing cleanse, conditioning treatment and your choice of finish." },
  { id: "h3", name: "Restorative Treatments", category: "Hair", time: "1 hr", price: "$85", deposit: "$20", desc: "Targeted care for dry, damaged or weakened hair." },
  { id: "h4", name: "Haircuts & Trims", category: "Hair", time: "45 min", price: "$45", deposit: "$15", desc: "Maintain healthy ends without sacrificing unnecessary length." },
  { id: "h5", name: "Protective Styling", category: "Hair", time: "3 hr", price: "$180", deposit: "$40", desc: "Beautiful, versatile styles designed to minimize daily manipulation." },
]
const BEAUTY = [
  { id: "s1", name: "Signature facial", category: "Skin", time: "1 hr", price: "$120", deposit: "$30", desc: "Cleanse, exfoliate, mask and massage." },
  { id: "s2", name: "Classic lash set", category: "Lashes", time: "1 hr 30 min", price: "$140", deposit: "$40", desc: "One lash to each of yours, soft and natural." },
  { id: "s3", name: "Brow lamination", category: "Brows", time: "45 min", price: "$75", deposit: "$20", desc: "Full, brushed-up brows that last six weeks." },
  { id: "s4", name: "Lash fill", category: "Lashes", time: "1 hr", price: "$70", deposit: "$20", desc: "Every two to three weeks." },
]
export const sampleServices = (kind?: string) => (kind === "hair" ? HAIR : BEAUTY)

// What a template shows in its menu while the team makes it, by what it's for. Each owner's own store shows what they sell.
export const partsForKind = (kind?: string): ("booking" | "shop" | "community")[] =>
  kind === "shop" ? ["shop"] : kind === "ministry" ? ["community"] : ["booking"]
