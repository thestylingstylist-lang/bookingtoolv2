// A store's community settings and emails, with plain defaults so a new store works from day one.
export type CommunityEmail = { on: boolean; subject: string; text: string }
export type CommunityConfig = {
  name?: string
  welcome?: string
  cover?: string
  comments?: boolean
  emails?: Partial<Record<CommunityEmailKey, Partial<CommunityEmail>>>
}
export type CommunityEmailKey = "welcome" | "gifter" | "reminder" | "miss" | "ended"

export const EMAIL_INFO: { key: CommunityEmailKey; name: string; when: string }[] = [
  { key: "welcome", name: "Welcome", when: "Sent the moment someone joins" },
  { key: "gifter", name: "Thank you, gifter", when: "When a member starts giving a little extra each month" },
  { key: "reminder", name: "Event reminder", when: "The day before each event they\u2019re coming to" },
  { key: "miss", name: "We miss you", when: "After two quiet weeks" },
  { key: "ended", name: "Membership ended", when: "When a membership is cancelled" },
]

const DEFAULT_EMAILS: Record<CommunityEmailKey, CommunityEmail> = {
  welcome: { on: true, subject: "Welcome to {community}", text: "Welcome, {first}. We\u2019re so glad you\u2019re here.\n\nYour first step: step inside and introduce yourself." },
  gifter: { on: true, subject: "Thank you, {first}", text: "Thank you for becoming a gifter, {first}.\n\nYour gift helps keep {community} going, and it means more than you know." },
  reminder: { on: true, subject: "Tomorrow: {event}", text: "Hi {first},\n\nJust a reminder that {event} is tomorrow, {when}. We\u2019ll see you there." },
  miss: { on: true, subject: "We miss you, {first}", text: "It\u2019s been a little while, {first}. Here\u2019s an open door back in: come see what\u2019s new this week." },
  ended: { on: false, subject: "Thank you for walking with us", text: "Thank you for being part of {community}, {first}. The door is always open whenever you\u2019re ready to come back." },
}

export function community(c: CommunityConfig | null | undefined, storeName: string) {
  const emails = Object.fromEntries(
    (Object.keys(DEFAULT_EMAILS) as CommunityEmailKey[]).map((k) => [k, { ...DEFAULT_EMAILS[k], ...(c?.emails?.[k] ?? {}) }]),
  ) as Record<CommunityEmailKey, CommunityEmail>
  return {
    name: c?.name?.trim() || "The Circle",
    welcome: c?.welcome?.trim() || "",
    cover: c?.cover || null,
    comments: c?.comments !== false,
    emails,
    storeName,
  }
}

// Fills {first}, {community}, {event}, {when} in an email.
export function fill(t: string, v: Record<string, string>) {
  return t.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m)
}
