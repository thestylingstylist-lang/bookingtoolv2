import "server-only"
// The welcome email to a new store owner, sent the moment their store is made. Alecia's words; Camille sends and signs it.
import { sendEmail } from "@/lib/email"
import { letterHtml, para, button, esc } from "@/lib/letter"

export async function sendWelcome(to: string, ownerName: string) {
  const first = ownerName.trim().split(/\s+/)[0] || "there"
  const site = "https://www.marvberry.com"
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
      para(`<strong>Support</strong> — ${esc(support)}`), button(`${site}/shop/open?to=help`, "Get support"),
      para(`<strong>Feedback</strong> — ${esc(feedback)}`), button(`${site}/shop/open?to=feedback`, "Share your feedback"),
      ...close.map((l) => para(esc(l)))].join(""),
    signature: "Camille",
    role: "Onboarding Specialist, Marvberry",
  })
  const text = [`Hi ${first},`, ...lines, `Support — ${support}\n${site}/shop/open?to=help`, `Feedback — ${feedback}\n${site}/shop/open?to=feedback`, ...close, "Camille\nOnboarding Specialist, Marvberry"].join("\n\n")
  return sendEmail({ to, subject: "Welcome to Marvberry", html, text, fromName: "Camille at Marvberry", replyTo: "team@marvberry.com" }).catch(() => false)
}
