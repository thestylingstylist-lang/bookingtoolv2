// What Marvberry sells, one page each, in plain words. Only what's built today is promised; anything coming says so.
export type Block = { h: string; p: string; bullets: string[]; img?: string; alt?: string; phone?: boolean }
export type Product = { hero?: string; slug: string; name: string; line: string; h1: string; em: string; sub: string; blocks: Block[]; diff: [string, string]; faq: [string, string][] }

export const PRODUCTS: Product[] = [
  {
    slug: "booking", name: "Booking", line: "Get booked and paid up front.",
    h1: "A full calendar,", em: "without chasing anyone.",
    sub: "Clients pick a time, pay a deposit and get everything they need in one email. You stop texting back and forth, and start seeing who comes back.",
    blocks: [
      { h: "Clients book themselves, any hour", p: "Your services, prices and times are right on your page. People pick a time that's actually free and book it from their phone.", bullets: ["Services with prices, times and photos", "Only real free times show up", "Your team, each with their own hours", "Works on any phone, no app to download"], img: "/home/booking-phone.webp", alt: "Booking on a phone", phone: true },
      { h: "Paid before they walk in", p: "A deposit holds the spot, so a no-show costs them, not you. The rest is paid at the visit.", bullets: ["Deposits paid online when they book", "Card, Apple Pay, Google Pay and Cash App", "Money goes straight to your bank", "VIP prices for your regulars"], img: "/home/schedule.webp", alt: "The schedule in the back office" },
      { h: "Your time, your rules", p: "You decide how far ahead people can book, how much notice you need, and when you're closed.", bullets: ["How far ahead clients can book", "Notice you need before a booking", "Breaks between clients", "Days off and holidays"] },
      { h: "Everyone knows where to be", p: "Your address or video link goes out only after someone books. Every client gets one email with the time, the place and the price.", bullets: ["Address stays private until they book", "Zoom link for online sessions", "Each service can meet somewhere different", "Your day, week or month at a glance"] },
    ],
    diff: ["Most booking tools stop once the appointment is made.", "Marvberry keeps working the client. You see every visit and what they've spent, who your VIPs and regulars are, and who's due back this week."],
    faq: [
      ["I use Acuity now. Can I move?", "Yes. Paste your Acuity booking link and your services come over with their prices, times and descriptions. Your client list comes over from a spreadsheet."],
      ["Do my clients need an account?", "No. They pick a time, pay the deposit and they're booked. Everything they need comes by email."],
      ["Can I take deposits?", "Yes. Set a deposit on any service. Clients see the full price and the deposit before they book."],
      ["Can my team take bookings too?", "Yes. Each person gets their own hours and the services they do."],
    ],
  },
  {
    slug: "coaching", name: "Coaching", line: "Sell your sessions and programs.",
    h1: "Sell your time", em: "at what it's worth.",
    sub: "One-to-one sessions on Zoom or in person, packages clients pay for monthly, and a full history of every client, so each session builds on the last.",
    blocks: [
      { h: "Sessions people can book", p: "Set the length and the price. Clients book a time that's free, and the Zoom link reaches them once they've paid.", bullets: ["Zoom or in person, per session", "Set length, price and deposit", "Link sent only after booking", "Your calendar, your hours"], img: "/home/booking-phone.webp", alt: "Booking a session on a phone", phone: true },
      { h: "Packages and programs", p: "Turn single sessions into steady income. Clients pay monthly for a set number of sessions or for a membership.", bullets: ["Session plans paid monthly", "Memberships in the same cart", "Discount codes for your launches", "Payments straight to your bank"] },
      { h: "Know every client", p: "Notes, photos and every session in one place, so you walk in knowing where they left off.", bullets: ["Notes on every client", "Every visit and what they've spent", "Who comes most, and who's due back", "Bring your client list over"], img: "/home/clients.webp", alt: "The clients page" },
      { h: "A space for your group", p: "Bring your clients together between sessions with posts, groups and live events.", bullets: ["Members feed for your clients", "Groups, open or ask to join", "Events with \u201cI\u2019m coming\u201d", "Go live with one button"] },
    ],
    diff: ["Most coaching tools stop at the calendar.", "Marvberry keeps your clients close between sessions, and shows you who's ready to come back."],
    faq: [
      ["Can I run sessions on Zoom?", "Yes. Add your Zoom link to the session, and clients get it in their booking email once they've booked."],
      ["Can clients pay monthly?", "Yes. Set up a session plan or a membership and they're billed each month."],
      ["Can I have a group as well as one-to-one?", "Yes. Turn on Community and your clients get a members space, groups and events."],
    ],
  },
  {
    hero: "/home/hero-shot.webp", slug: "community", name: "Community", line: "Give your people somewhere to gather.",
    h1: "Your people,", em: "in your own space.",
    sub: "A members space on your own site, with posts that look designed, groups, live events and paid memberships. No social media rules, and no one else's ads.",
    blocks: [
      { h: "Posts that look designed", p: "Pick a ready-made look in your brand colours, write your words, and post. No design tool to learn.", bullets: ["Ready-made post looks", "Your brand colours built in", "Photos and video", "Members can post too"] },
      { h: "Groups for every circle", p: "Make a group for each program, city or interest. Open it to everyone, or let people ask to join.", bullets: ["Open groups or ask to join", "You let people in", "Members only see their groups", "An email when someone asks"] },
      { h: "Events and live sessions", p: "Host on Zoom or in person. Members tap \u201cI\u2019m coming\u201d, and you go live with one button.", bullets: ["Zoom or in person", "\u201cI\u2019m coming\u201d replies", "Go live in one tap", "Members see what's coming up"] },
      { h: "Members who pay", p: "Free, by donation or paid. Memberships go in the same cart as everything else you sell.", bullets: ["Free or paid memberships", "Billed monthly", "Same cart as your shop", "Money straight to your bank"] },
    ],
    diff: ["Most community tools stop at the group chat.", "On Marvberry your community lives next to your shop and your bookings, so a member can become a client in one tap."],
    faq: [
      ["How is this different from a Facebook group?", "It's on your own site, under your name. No ads, no algorithm deciding who sees your posts, and you can charge for it."],
      ["Do members need to download an app?", "No. It works in any browser, on a phone or a computer."],
      ["Can I make it paid?", "Yes. Free, by donation or paid monthly, and you can mix them."],
    ],
  },
  {
    hero: "/home/hero-shot.webp", slug: "shop", name: "Shop", line: "Sell what you make.",
    h1: "A shop that checks out", em: "in seconds.",
    sub: "Your products, sizes and stock in one place, with a checkout that slides open right on the page. The money goes to your bank.",
    blocks: [
      { h: "Checkout right on the page", p: "The cart slides open and checkout happens there. No jumping to another site, so fewer people drop off.", bullets: ["Your own branded checkout", "Card, Apple Pay, Google Pay and Cash App", "Receipts sent automatically", "Discount codes, up to 100% off"] },
      { h: "Products the way you sell them", p: "Sizes with their own prices, photos, collections and downloads.", bullets: ["Sizes, each with its own price", "Collections", "Digital downloads", "Memberships in the same cart"] },
      { h: "Stock you can trust", p: "Every sale takes one off the count. Sold-out items can't be bought, and you see what's running low.", bullets: ["Counts go down with every sale", "Sold out shows by itself", "Running low list", "Per size, too"] },
      { h: "No sale slips away quietly", p: "See who started checking out and didn't finish, and why, so you know who to follow up with.", bullets: ["Unfinished checkouts", "Why the payment stopped", "Who came back and paid", "Move from Shopify, Squarespace or Wix"] },
    ],
    diff: ["Most shop builders stop at the sale.", "Marvberry shows you who your best customers are, what they buy, and when to bring them back."],
    faq: [
      ["I'm on Shopify, Squarespace or Wix. Can I move?", "Yes. Export your products and drop the file in. Photos, prices and sizes come over."],
      ["Where does the money go?", "Straight to your own bank. Marvberry never holds your sales."],
      ["Can I sell downloads?", "Yes. Digital products are delivered after checkout."],
    ],
  },
]

// Shown under the products in the menu: what every plan comes with.
export const EVERY_PLAN: [string, string][] = [
  ["Design Studio", "Build your site right on the page"],
  ["Client insights", "Who's worth most, and who's due back"],
  ["Google-ready", "Found in local search and AI tools"],
  ["Start here", "A guided first walk-through"],
]
