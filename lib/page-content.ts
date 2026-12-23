// The words and photos on a store's designed page. Anything the owner hasn't changed keeps the design's original.
export type PageField = { key: string; label: string; kind: "text" | "long" | "photo"; section: string }

export const DORRAINE_FIELDS: PageField[] = [
  { section: "Opening words", key: "intro1", label: "First paragraph", kind: "long" },
  { section: "Opening words", key: "intro2", label: "Second paragraph", kind: "long" },
  { section: "Covenant Counsel", key: "cov_photo", label: "Photo", kind: "photo" },
  { section: "Covenant Counsel", key: "cov_title", label: "Title", kind: "text" },
  { section: "Covenant Counsel", key: "cov_line", label: "Short line", kind: "long" },
  { section: "Covenant Counsel", key: "cov_body", label: "Text", kind: "long" },
  { section: "Covenant Counsel", key: "cov_link", label: "Link words", kind: "text" },
  { section: "Royal Garment", key: "royal_photo", label: "Photo", kind: "photo" },
  { section: "Royal Garment", key: "royal_title", label: "Title", kind: "text" },
  { section: "Royal Garment", key: "royal_sub", label: "Small word under the title", kind: "text" },
  { section: "Royal Garment", key: "royal_body", label: "Text", kind: "long" },
  { section: "Royal Garment", key: "royal_link", label: "Button words", kind: "text" },
  { section: "Resources", key: "res_title", label: "Title", kind: "text" },
  { section: "Encouragement", key: "enc_photo", label: "Photo", kind: "photo" },
  { section: "Encouragement", key: "enc_title", label: "Title", kind: "text" },
  { section: "Encouragement", key: "enc_body", label: "Text", kind: "long" },
]

const P = "/stores/dorraine-ministry"
export const DORRAINE_DEFAULTS: Record<string, string> = {
  intro1: "If you desire a closer relationship with God but struggle to understand His Word, find the words to pray, or feel confident in your faith, this space is for you.",
  intro2: "Your walk with God is personal. You deserve a place where you can ask without fear, learn without judgment, and grow without comparison.",
  cov_photo: `${P}/covenant.jpg`,
  cov_title: "Covenant Counsel",
  cov_line: "You don’t have to navigate\nlife’s challenges alone.",
  cov_body: "Learn to navigate life’s challenges, strengthen your relationships, and make decisions together in alignment with God’s Word. Build a marriage rooted in faith, understanding, and unity.",
  cov_link: "Explore Covenant Counsel",
  royal_photo: `${P}/royal.jpg`,
  royal_title: "Royal Garment",
  royal_sub: "Transformation",
  royal_body: "Grow in your understanding of God’s Word, discover your identity in Christ, and learn to live confidently under His covenant. Here, your questions are welcomed, your voice matters, and your growth is celebrated.",
  royal_link: "Join The Community",
  res_title: "Resources for Your Walk",
  enc_photo: `${P}/encourage.jpg`,
  enc_title: "A Little Encouragement Along the Way",
  enc_body: "Receive words of encouragement, biblical insights, and practical guidance to help you live out your faith in everyday life.",
}

export function pageText(saved: Record<string, string> | null | undefined): Record<string, string> {
  const out = { ...DORRAINE_DEFAULTS }
  for (const [k, v] of Object.entries(saved ?? {})) if (k in out && typeof v === "string" && v.trim()) out[k] = v
  return out
}
