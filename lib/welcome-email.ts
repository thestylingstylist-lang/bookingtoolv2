import "server-only"
// The welcome email to a new store owner, sent the moment their store is made. Alecia's words; Camille sends and signs it.
import { sendEmail } from "@/lib/email"
import { letterHtml, para, button, esc } from "@/lib/letter"

export async function sendWelcome(to: string, ownerName: string) {
  const first = ownerName.trim().split(/\s+/)[0] || "there"
  const base = "https://www.marvberry.com/shop/manage"
  const lines = [
    "Of all the places you could have chosen to build your business, you chose Marvberry. That means something to us.",
    "We're here to help you make more of the business you're building. And we want you to know that you don't have to figure everything out on your own.",
    "There are two places inside your dashboard I'd love for you to get familiar with.",
  ]
  const support = "Have a question or need help getting something done? We're here."
  const feedback = "Wish Marvberry could do something it doesn't do yet? Miss a feature from another platform? Have an idea that would make running your business easier? Tell us."
  const close = [
    "We personally review every suggestion, take your feedback seriously and move quickly to make Marvberry better.",
    "After all, who better to help shape Marvberry than the people building their businesses with it?",
    "I'm so glad you're here.",
  ]
  const html = letterHtml({
    eyebrow: "Welcome to Marvberry",
    wordmark: true,
    heading: "Welcome to Marvberry",
    body: [para(`Hi ${esc(first)},`), ...lines.map((l) => para(esc(l))),
      para(`<strong>Support</strong> — ${esc(support)}`), button(`${base}?help=1`, "Get support"),
      para(`<strong>Feedback</strong> — ${esc(feedback)}`), button(`${base}?feedback=1`, "Share your feedback"),
      ...close.map((l) => para(esc(l)))].join(""),
    signature: "Camille",
    role: "Marvberry",
  })
  const text = [`Hi ${first},`, ...lines, `Support — ${support}\n${base}?help=1`, `Feedback — ${feedback}\n${base}?feedback=1`, ...close, "Camille\nMarvberry"].join("\n\n")
  return sendEmail({ to, subject: "Welcome to Marvberry", html, text, fromName: "Camille at Marvberry", replyTo: "team@marvberry.com" }).catch(() => false)
}
