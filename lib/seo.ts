// How a store shows up on Google: her search title and description, her site icon, and her business details
// in the format Google reads (address, phone, hours), so "near me" searches can find her.
export type Seo = { title?: string; description?: string; icon?: string; share?: string; kind?: string; street?: string; city?: string; region?: string; zip?: string; country?: string; phone?: string; hours?: string; gbp?: string; area?: string; about?: string; founder?: string; since?: string; instagram?: string; facebook?: string; tiktok?: string; youtube?: string }

export const KINDS: [string, string][] = [
  ["BeautySalon", "Beauty salon"], ["NailSalon", "Nail salon"], ["HairSalon", "Hair salon"], ["DaySpa", "Spa"],
  ["HealthAndBeautyBusiness", "Lash or brow studio"], ["Church", "Church or ministry"], ["Store", "Shop"],
  ["ProfessionalService", "Coach or consultant"], ["LocalBusiness", "Other local business"],
]

export const seoOf = (v: unknown): Seo => (v && typeof v === "object" ? (v as Seo) : {})

// Google shows about 60 characters of a title and 155 of a description.
export function seoTitle(name: string, s: Seo) { return (s.title || (s.city ? `${name} | ${s.city}` : name)).slice(0, 70) }

// What Google reads behind the page. Customers never see it.
export function businessData(name: string, url: string, s: Seo, image?: string | null, offers: { name: string; price?: number; kind: "Service" | "Product" }[] = []) {
  const hasPlace = s.street || s.city
  const same = [s.instagram, s.facebook, s.tiktok, s.youtube, s.gbp].filter((x): x is string => !!x && /^https?:\/\//.test(x))
  return {
    "@context": "https://schema.org",
    "@type": s.kind || "LocalBusiness",
    name, url,
    ...(s.description ? { description: s.description } : {}),
    ...(image ? { image } : {}),
    ...(s.phone ? { telephone: s.phone } : {}),
    ...(hasPlace ? { address: { "@type": "PostalAddress", ...(s.street ? { streetAddress: s.street } : {}), ...(s.city ? { addressLocality: s.city } : {}), ...(s.region ? { addressRegion: s.region } : {}), ...(s.zip ? { postalCode: s.zip } : {}), addressCountry: s.country || "US" } } : {}),
    ...(s.hours ? { openingHours: s.hours.split(/\n|;/).map((x) => x.trim()).filter(Boolean) } : {}),
    // The rest is what search and AI tools use to trust a business: who runs it, where it serves, where else it lives online, and what it offers.
    ...(s.about ? { disambiguatingDescription: s.about } : {}),
    ...(s.founder ? { founder: { "@type": "Person", name: s.founder } } : {}),
    ...(s.since ? { foundingDate: s.since } : {}),
    ...(s.area ? { areaServed: s.area } : s.city ? { areaServed: s.city } : {}),
    ...(same.length ? { sameAs: same } : {}),
    ...(offers.length ? { hasOfferCatalog: { "@type": "OfferCatalog", name: `${name} offers`, itemListElement: offers.slice(0, 40).map((o) => ({ "@type": "Offer", ...(o.price != null ? { price: (o.price / 100).toFixed(2), priceCurrency: "USD" } : {}), itemOffered: { "@type": o.kind, name: o.name } })) } } : {}),
  }
}

// A short list of what would help her be found, in plain words.
export function seoChecks(name: string, s: Seo) {
  const title = seoTitle(name, s)
  return [
    { ok: !!s.city && title.toLowerCase().includes(s.city.toLowerCase()), text: "Your town or city is in your search title" },
    { ok: (s.description ?? "").length >= 70, text: "Your search description says what you do, in a sentence or two" },
    { ok: !!(s.street && s.city), text: "Your address is filled in" },
    { ok: !!s.phone, text: "Your phone number is filled in" },
    { ok: !!s.hours, text: "Your opening hours are filled in" },
    { ok: !!s.icon, text: "Your site icon is added" },
    { ok: (s.about ?? "").length >= 120, text: "Your story is filled in, so AI tools can describe you" },
    { ok: !!(s.instagram || s.facebook || s.tiktok || s.youtube), text: "Your social pages are linked, so Google knows they're you" },
    { ok: !!s.gbp, text: "Your Google Business Profile is set up and linked" },
  ]
}
