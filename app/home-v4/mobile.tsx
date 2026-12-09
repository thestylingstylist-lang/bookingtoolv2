"use client"

// The phone version of the homepage below the hero: the same sections and the same approved words,
// stacked. The product pictures are taken from the desktop frames.
import { useState } from "react"

const SUITE = "/checkout"
const FITTING = "/chat"

const JOURNEY = [
  ["01", "Appointments", "Give every client a personal introduction to your business, with a booking experience that reflects your brand and respects your time."],
  ["02", "Agreements", "Make the transition from conversation to commitment seamless, with agreements your clients can review and sign digitally."],
  ["03", "Client Page", "Give each client a dedicated space for their journey with you, keeping their information and next steps together."],
  ["04", "Deal Progress", "Manage a growing number of transactions while staying attentive to the details, deadlines and commitments of each deal."],
]

const SECURITY = [
  ["Encrypted in transit", "Everything is protected while it moves."],
  ["Encrypted at rest", "Everything is protected while it’s stored."],
  ["Locked to each account", "Every agent’s business is sealed off from every other."],
  ["Private documents", "Files open only through links that expire."],
  ["Card details never stored", "Payments are handled without card numbers ever reaching us."],
]

const SUITE_LIST = [
  ["Your paperwork, handled", "Diana drafts offers, follow-ups and agreements"],
  ["Nothing goes out without you", "You approve every message"],
  ["Clients book you, on your terms", "Your own booking page, in your brand"],
  ["A private suite for every client", "No logins, no passwords"],
  ["Signatures without the chase", "Agreements signed online"],
  ["Every deal at a glance", "Progress and next steps in one place"],
  ["Your digital business card", "Ready to share, wherever you meet people"],
  ["Ready in one call", "No setup on your end"],
]

const ATELIER_LIST = [
  ["Everything in the Suite", "Diana, booking, client suites, your digital business card"],
  ["Your brand, everywhere", "Designed around your name"],
  ["Your paperwork, built in", "Your agreements and forms"],
  ["Your process, kept", "Built the way you already work"],
  ["Room for your team", "For established agents and teams"],
  ["A private handover", "From consultation to handover, ten at a time"],
]

const STEPS = [
  ["01", "The consultation", "We learn how you work."],
  ["02", "The design", "Drawn around you."],
  ["03", "The craftsmanship", "Built to fit."],
  ["04", "The private handover", "Ready, and yours."],
]

const FAQ = [
  ["Is Marvberry right for you?", "It is if your business runs on relationships. If you want to grow, take exceptional care of your clients and spend more time doing the work you love, without hiring, training and checking on someone new. If you’d rather keep every detail on your own desk, it isn’t."],
  ["How do I get started?", "Choose your suite and you have access right away. Then one call with your Client Advisor, and your suite is ready, with your brokerage, your agreements and your name on it. You won’t set anything up. And it’s backed by our 30-day money-back guarantee."],
  ["What comes with the Marvberry Suite?", "Diana, your executive assistant, who drafts your offers, follow-ups and agreements in your voice. Nothing goes out until you approve it. Your own booking page. A private suite for every client, with no logins or passwords. Agreements signed online. Every deal’s progress in one place. Your digital business card. All for $150 a month."],
  ["What is the Atelier?", "A tailored design for established agents and teams who want their whole business built around how they already work, all in one place. Everything in the Suite, made around your brand, your paperwork and your process. We only work on 10 at a time. Private commissions from $2,500."],
  ["Is my clients’ information private?", "Private by design. Everything in your suite is encrypted, while it moves and while it’s stored. Every agent’s business is sealed off from every other. Files open only through links that expire, and card numbers never reach us."],
  ["Our design philosophy", "Technology should enhance your quality of life. Not become another thing you have to manage. Your business can grow without your service becoming any less yours."],
]

// eslint-disable-next-line @next/next/no-img-element
const Pic = ({ src, alt }: { src: string; alt: string }) => <img className="mpic" src={src} alt={alt} loading="lazy" />

export default function Mobile() {
  const [open, setOpen] = useState(0)
  return (
    <div className="mob">
      <section className="ms light" id="m02">
        <h2>Grow without becoming generic.</h2>
        <p className="lead">Your business grows. Your service remains <em>unmistakably yours.</em></p>
        <p className="body">A connected experience for every client, from first appointment to closing — designed around your process, your brand and the way you serve.</p>
        <p className="lab">The client journey</p>
        <ol className="steps">
          {JOURNEY.map(([n, t, d]) => (
            <li key={n}><span className="num">{n}</span><h3>{t}</h3><p>{d}</p></li>
          ))}
        </ol>
        <Pic src="/home/v4/m02.jpg" alt="A client's booking page, with Samantha Reed of Ellis & Co." />
      </section>

      <section className="ms light">
        <p className="lab">Meet Diana.</p>
        <h2>Delegate the work, <em>not the relationship.</em></h2>
        <p className="lead">Being there for your clients doesn&rsquo;t mean doing everything yourself.</p>
        <p className="body">With Diana, you can delegate the work behind each transaction while staying in control of how your business operates.</p>
        <p className="lead it">Just ask Diana.</p>
        <ul className="asks">
          <li>Draft a follow-up to the seller&rsquo;s agent on Priya&rsquo;s offer.</li>
          <li>Draft an offer for Kelly.</li>
          <li>Set up a first call with Kelly.</li>
          <li>Send Kelly her buyer agreement to sign.</li>
        </ul>
        <Pic src="/home/v4/m03.jpg" alt="Diana's draft follow-up, ready to send" />
      </section>

      <section className="ms light">
        <h2>Luxury isn&rsquo;t just about what your clients see. <em>It&rsquo;s how you make them feel.</em></h2>
        <p className="body">From the first showing to the closing table, give your clients a private space to explore listings, share their thoughts, schedule showings, request an offer and follow their deal.</p>
        <p className="lead">No accounts to create. No passwords to remember. Just a direct connection to you.</p>
        <p className="lead gold it">Always informed. Always involved. Always your client.</p>
        <Pic src="/home/v4/m04.jpg" alt="Kelly's private suite" />
        <p className="lab center">Curated property collections</p>
        <h2 className="center">Every home, <em>thoughtfully selected.</em></h2>
        <p className="body center">Give your clients a private space to explore their property collection, share what they love and decide what they&rsquo;d like to see next.</p>
        <Pic src="/home/v4/curated.jpg" alt="Kelly's curated homes in her private suite" />
      </section>

      <section className="ms light">
        <h2>Built for agents whose business runs on <em>relationships.</em></h2>
        <p className="body">For agents who want to grow their business, take exceptional care of their clients and spend more time doing the work they love.</p>
        <p className="body">Whether you&rsquo;re building your business or managing an established clientele, Marvberry is designed around the agent you want to become.</p>
      </section>

      <section className="ms dark" id="m06">
        <p className="lab">The Marvberry Suite</p>
        <h2>You know you need help. <em>You just don&rsquo;t want another person to hire, train and check on.</em></h2>
        <p className="lead gold it">Just ask Diana.</p>
        <ul className="quotes">
          <li>&ldquo;Send Kelly her buyer agreement.&rdquo;</li>
          <li>&ldquo;Draft the offer on 8 Hartwell Road.&rdquo;</li>
          <li>&ldquo;Follow up with the seller&rsquo;s agent.&rdquo;</li>
        </ul>
        <p className="lead">She does it in your own voice. Nothing goes out until you approve it.</p>
        <p className="price">$150 <span>/month</span></p>
        <p className="small">Immediate access. Personal setup assistance included.</p>
        <a className="btn ivory" href={SUITE}>Get your Marvberry suite</a>
        <Pic src="/home/v4/m06.jpg" alt="Samantha's Marvberry suite" />
      </section>

      <section className="ms light center">
        <h2>You won&rsquo;t set <em>anything</em> up.</h2>
        <p className="lead">One call with your Client Advisor, and your suite is ready, with your brokerage, your agreements and your name on it.</p>
        <p className="gold it lead">Then the paperwork goes to Diana, not you.</p>
        <a className="btn char" href={SUITE}>Get your Marvberry suite</a>
        <Pic src="/home/v4/m07.jpg" alt="The suite, ready: brokerage and agreements" />
      </section>

      <section className="ms claret" id="m08">
        <h2>The <em>Atelier</em></h2>
        <p className="lead">A tailored design for established agents and teams who want their whole business built around how they already work, all in one place.</p>
        <p className="small">We only work on 10 at a time. When one is handed over, a new spot opens.</p>
        <p className="lead">Private commissions from $2,500.</p>
        <ol className="steps two">
          {STEPS.map(([n, t, d]) => (
            <li key={n}><span className="num">{n}</span><h3>{t}</h3><p>{d}</p></li>
          ))}
        </ol>
        <a className="btn cream" href={FITTING}>Request a private fitting</a>
        <Pic src="/home/v4/m08.jpg" alt="Your brand, your paperwork, your process, your way of taking care of people" />
      </section>

      <section className="ms dark" id="m09">
        <h2>Private by <em>design.</em></h2>
        <p className="lead">Everything in your suite is encrypted.</p>
        <ul className="sec">
          {SECURITY.map(([t, d]) => (
            <li key={t}><h3>{t}</h3><p>{d}</p></li>
          ))}
        </ul>
        <Pic src="/home/v4/m09.jpg" alt="Your suite, drawn as a private building" />
      </section>

      <section className="ms stone">
        <h2 className="center">Get back to being the agent your clients chose.</h2>
        <p className="lead it center">Start this week.</p>
        <div className="col cs">
          <p className="lab">Most agents start here</p>
          <h3 className="ct">The Marvberry Suite</h3>
          <p className="cp">$150 <span>/month · immediate access</span></p>
          <ul>{SUITE_LIST.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul>
          <a className="btn ivory" href={SUITE}>Get your Marvberry suite</a>
        </div>
        <div className="col ca">
          <p className="lab">Made entirely around you</p>
          <h3 className="ct">The <em>Atelier</em></h3>
          <p className="cp"><span>Private commissions from</span> $2,500</p>
          <ul>{ATELIER_LIST.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ul>
          <a className="btn line" href={FITTING}>Request a private fitting</a>
        </div>
        <p className="small center">Whichever you choose, it&rsquo;s backed by our 30-day money-back guarantee.</p>
      </section>

      <section className="ms light">
        <h2>Get to know <em>Marvberry.</em></h2>
        <div className="faq">
          {FAQ.map(([q, a], i) => (
            <div key={q} className={open === i ? "q on" : "q"}>
              <button type="button" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                <span>{q}</span><span className="pm">{open === i ? "–" : "+"}</span>
              </button>
              {open === i && <p>{a}</p>}
            </div>
          ))}
        </div>
      </section>

      <footer className="ms dark mfoot">
        <p className="lab">House of Marvberry · Marvberry, New York. · Designed around you.</p>
        <nav>
          <a href="#m06">The Marvberry Suite</a>
          <a href="#m08">The Atelier</a>
          <a href="#m09">Security and privacy</a>
          <a href="/privacy">Privacy policy</a>
          <a href="/terms">Terms</a>
          <a href="mailto:team@marvberry.com">Contact</a>
        </nav>
        <p className="small">© 2026 Marvberry. All rights reserved.</p>
      </footer>
    </div>
  )
}

export const MOBILE_CSS = `
.hv3 .mob{display:none}
@media(max-width:760px){
.hv3 .frames .dcf{display:none}
.hv3 .mob{display:block}
}
.hv3 .mob .ms{padding:56px 24px 60px;font-family:'IBM Plex Mono',monospace;scroll-margin-top:104px}
.hv3 .mob .light{background:#F8F8F8;color:#242424}
.hv3 .mob .dark{background:#171716;color:#EDE7DB}
.hv3 .mob .claret{background:#5A0E1C;color:#F6EFE4}
.hv3 .mob .stone{background:#EAE4D9;color:#242424}
.hv3 .mob h2{margin:0 0 18px;font:400 38px/1.08 'Cormorant Garamond',Georgia,serif;letter-spacing:-.005em}
.hv3 .mob h2 em,.hv3 .mob h3 em{font-style:italic}
.hv3 .mob h3{margin:0;font:400 23px/1.2 'Cormorant Garamond',Georgia,serif}
.hv3 .mob .lead{margin:0 0 16px;font:400 21px/1.45 'Cormorant Garamond',Georgia,serif}
.hv3 .mob .it{font-style:italic}
.hv3 .mob .body{max-width:none;color:inherit;margin:0 0 16px;font:300 14px/1.75 'IBM Plex Mono',monospace;opacity:.85}
.hv3 .mob .small{margin:0 0 16px;font:300 12.5px/1.7 'IBM Plex Mono',monospace;opacity:.75}
.hv3 .mob .note{display:block;border:0;padding:0;margin:14px 0 0;font:300 12.5px/1.6 'IBM Plex Mono',monospace;opacity:.7}
.hv3 .mob .lab{margin:28px 0 14px;font:400 11px/1.6 'IBM Plex Mono',monospace;letter-spacing:.22em;text-transform:uppercase;color:#9C7F4A}
.hv3 .mob .ms>.lab:first-child{margin-top:0}
.hv3 .mob .dark .lab,.hv3 .mob .claret .lab,.hv3 .mob .dark .gold{color:#B39762}
.hv3 .mob .gold{color:#9C7F4A}
.hv3 .mob .center{text-align:center}
.hv3 .mob .steps{list-style:none;margin:0 0 28px;padding:0}
.hv3 .mob .steps li{padding:16px 0;border-top:1px solid rgba(36,36,36,.12)}
.hv3 .mob .claret .steps li{border-color:rgba(246,239,228,.2)}
.hv3 .mob .steps .num{display:block;margin-bottom:4px;font:400 11px 'IBM Plex Mono',monospace;letter-spacing:.2em;color:#9C7F4A}
.hv3 .mob .claret .steps .num{color:#B39762}
.hv3 .mob .steps p,.hv3 .mob .sec p{margin:6px 0 0;font:300 13px/1.7 'IBM Plex Mono',monospace;opacity:.8}
.hv3 .mob .steps.two{display:grid;grid-template-columns:1fr 1fr;column-gap:18px;align-items:start}
.hv3 .mob .asks,.hv3 .mob .quotes{list-style:none;margin:0 0 22px;padding:0}
.hv3 .mob .asks li{margin:0 0 10px;padding:13px 18px;border:1px solid #DDD6CA;border-radius:999px;background:#fff;font:400 13.5px/1.4 Inter,system-ui,sans-serif}
.hv3 .mob .quotes li{margin:0 0 8px;font:300 13.5px/1.6 'IBM Plex Mono',monospace;opacity:.85}
.hv3 .mob .sec{list-style:none;margin:8px 0 28px;padding:0 0 0 16px;border-left:1px solid #B39762}
.hv3 .mob .sec li{padding:10px 0}
.hv3 .mob .price{margin:28px 0 6px;padding-top:24px;border-top:1px solid #B39762;font:400 48px/1 'Cormorant Garamond',serif}
.hv3 .mob .price span{font:300 13px 'IBM Plex Mono',monospace;opacity:.7}
.hv3 .mob .btn{display:block;margin:18px 0 32px;padding:18px 10px;text-align:center;text-decoration:none;font:400 11.5px 'IBM Plex Mono',monospace;letter-spacing:.24em;text-transform:uppercase}
.hv3 .mob .btn.ivory{background:#EDE7DB;color:#111110}
.hv3 .mob .btn.char{background:#24221E;color:#F8F8F8}
.hv3 .mob .btn.cream{background:#F6EFE4;color:#5A0E1C}
.hv3 .mob .btn.line{border:1px solid rgba(246,239,228,.7);color:#F6EFE4}
.hv3 .mob .mpic{display:block;width:100%;height:auto;margin:8px 0 0;border-radius:6px;box-shadow:0 24px 50px -30px rgba(0,0,0,.35)}
.hv3 .mob .col{margin:28px 0 0;padding:30px 22px 6px}
.hv3 .mob .cs{background:#242424;color:#EDE7DB}
.hv3 .mob .ca{background:#5A0E1C;color:#F6EFE4}
.hv3 .mob .col .lab{margin-top:0;color:#B39762}
.hv3 .mob .ct{font-size:32px}
.hv3 .mob .cp{margin:14px 0 18px;font:400 26px 'Cormorant Garamond',serif}
.hv3 .mob .cp span{font:300 12px 'IBM Plex Mono',monospace;opacity:.75}
.hv3 .mob .col ul{list-style:none;margin:0;padding:0}
.hv3 .mob .col li{padding:12px 0 12px 22px;border-top:1px solid rgba(237,231,219,.14);position:relative}
.hv3 .mob .col li::before{content:"\\2726";position:absolute;left:0;top:13px;color:#C9A86A;font-size:12px}
.hv3 .mob .col b{display:block;font:400 19px/1.3 'Cormorant Garamond',serif}
.hv3 .mob .col li span{display:block;margin-top:3px;font:300 11.5px/1.5 'IBM Plex Mono',monospace;opacity:.7}
.hv3 .mob .stone>.small{margin-top:26px}
.hv3 .mob .faq{border-top:1px solid rgba(36,36,36,.14)}
.hv3 .mob .q{border-bottom:1px solid rgba(36,36,36,.14)}
.hv3 .mob .q button{display:flex;width:100%;justify-content:space-between;gap:16px;align-items:center;padding:20px 0;background:none;border:0;color:#242424;text-align:left;font:400 22px/1.25 'Cormorant Garamond',serif;cursor:pointer}
.hv3 .mob .pm{color:#9C7F4A;font:300 18px 'IBM Plex Mono',monospace}
.hv3 .mob .q p{margin:0 0 22px;font:300 13px/1.75 'IBM Plex Mono',monospace;opacity:.85}
.hv3 .mob .mfoot nav{display:flex;flex-direction:column;gap:12px;margin:8px 0 28px}
.hv3 .mob .mfoot a{color:#EDE7DB;font:300 13px 'IBM Plex Mono',monospace;text-decoration:none}
`
