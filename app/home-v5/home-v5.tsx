// Marvberry home page, v5: what Marvberry is, what you can sell, the difference, Design Studio, how it works
// (hold, we build, claim, share), pricing by stage with Jumpstart for the first 20, questions, last call. v4 stays in ./home-v4.
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/jost/300.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import Globe from "./globe"

const START = "/shop"

// What it is, in three plain ideas.
const PILLARS = [
  ["Sell what you do", "Services, products, sessions or memberships. Your website, booking, shop and checkout, all in one place."],
  ["Keep your customers", "Every client's history, who comes most, and who's due back. So one visit turns into many."],
  ["Run it like a business", "See what's making you money and what to do next. Built by sales and business people, not tech people."],
]

const PARTS = [
  { k: "Booking", t: "Clients book themselves", d: "Your services, hours and rules. Deposits paid up front, and your address only goes out once they've booked." },
  { k: "Coaching", t: "Sell your sessions", d: "One-to-one calls on Zoom or in person, session packages, and notes on every client." },
  { k: "Shop", t: "Sell what you make", d: "Products, sizes, stock and a checkout that slides open right on the page. The money goes to your bank." },
  { k: "Community", t: "Keep your people close", d: "Members, posts, groups and live events, so the people who love you have somewhere to gather." },
]

const KNOWS = [
  ["Who's worth the most", "Every client's lifetime value, how often they come and what they always book."],
  ["Who's bringing people in", "See which clients refer friends, and what those friends have spent."],
  ["Who's due back", "VIPs and regulars, with special pricing, so nobody slips away."],
  ["What you actually keep", "Money in, minus what your supplies cost you. Week, month or year."],
]

// What actually happens, from saying yes to the first booking.
const STEPS = [
  ["Hold your spot", "Save your card in a minute. Nothing is charged until your store opens."],
  ["We build it with you", "Someone from Marvberry reaches out and sets up your site, services and photos with you. Moving from Acuity, Wix, Squarespace or Shopify? We bring your menu over."],
  ["Claim it and walk through", "You get a link to your finished site. Start here shows you, step by step, how bookings, orders and clients come in."],
  ["Share one link", "Put it in your bio and your texts. People book, buy or join, and you watch it come in."],
]

// Three stages, priced by where the business is. The first 20 stores start on Jumpstart.
const TIERS = [
  { n: "Starter", goal: "Make your first sales", m: "$29", y: "$289", save: "Save 17%", items: ["Your website, designed with you", "One part: booking, coaching, shop or community", "Payments straight to your bank", "Ready for Google and local search", "Every client's history and notes"] },
  { n: "Growth", goal: "Make it steady", m: "$59", y: "$589", save: "Save 17%", best: true, items: ["Everything in Starter", "Two parts, working together", "VIPs, regulars and VIP prices", "Who's due back this week", "Session packages and memberships", "Unfinished checkouts, and why"] },
  { n: "Scale", goal: "Grow without more hours", m: "$129", y: "$1,289", save: "Save $259", items: ["Everything in Growth", "All parts in one place", "Your team, each with their own hours", "Management tab: when it's time to hire (coming)", "Lessons on marketing and selling (coming)", "Contract templates and books basics (coming)"] },
]

const FAQ = [
  ["What is Marvberry, exactly?", "It's where you run your business online. Your website, booking, shop and community live together, and the back office shows you who your best customers are and what to do next. Think of it as your website and a business partner in one."],
  ["What happens after I hold my spot?", "Nothing is charged that day. When your spot opens, someone from Marvberry reaches out and builds your store with you. You get a link to claim it, and your first payment goes through then."],
  ["I already use Acuity, Wix, Squarespace or Shopify. Can I move?", "Yes. Paste your Acuity booking link and your services come over. Products come over from Shopify, Squarespace or Wix, and your client list comes over from a spreadsheet."],
  ["Do I need to be good with tech?", "No. If you can post on Instagram, you can do this. You tap what you want to change on your page, and it changes."],
  ["Where does my money go?", "Straight to your own bank. Marvberry never holds your sales."],
  ["What if it's not for me?", "You have 30 days from your first payment to ask for your money back. After 30 days, payments aren't refundable. You can cancel anytime."],
]

export default function HomeV5() {
  return (
    <div className="h5">
      <style>{CSS}</style>
      <header className="h5-nav">
        <a href="/" className="h5-logo" aria-label="Marvberry"><img src="/marvberry-wordmark.png" alt="Marvberry" /></a>
        <nav aria-label="Main">
          <a href="#what">What it is</a>
          <a href="#how">How it works</a>
          <a href="#price">Pricing</a>
          <a href="#questions">Questions</a>
        </nav>
        <div className="h5-nav-r">
          <a href="/login" className="h5-link">Sign in</a>
          <a href={START} className="h5-btn">Hold my spot</a>
        </div>
      </header>

      <section className="h5-hero">
        <p className="h5-kick">Business Jumpstart &middot; 20 spots at $9.99</p>
        <h1>Build a business,<br /><em>not just a website.</em></h1>
        <p className="h5-sub">Marvberry gives you your website, booking, shop and community in one place. Then it helps you grow: who your best clients are, who&rsquo;s due back, and what to do next.</p>
        <div className="h5-ctas">
          <a href={START} className="h5-btn h5-btn-lg">Hold my spot</a>
          <a href="#how" className="h5-ghost">See how it works</a>
        </div>
        <p className="h5-fine">Nothing charged until your store opens. We build it with you.</p>
        <div className="h5-shot">
          <img src="/home/hero-shot.webp" alt="A Marvberry store page on a computer and a phone, with the money report behind it" width={3200} height={1900} fetchPriority="high" />
        </div>
      </section>

      <Globe />

      <section className="h5-sec" id="what">
        <div className="h5-head">
          <p className="h5-kick">What it is</p>
          <h2>Most tools get you online. <em>Marvberry helps you run what comes after.</em></h2>
        </div>
        <ol className="h5-pillars">
          {PILLARS.map(([t, d]) => <li key={t}><h3>{t}</h3><p>{d}</p></li>)}
        </ol>
      </section>

      <section className="h5-sec" id="inside">
        <div className="h5-head">
          <p className="h5-kick">What you can sell</p>
          <h2>Everything your business needs, <em>in one link.</em></h2>
        </div>
        <div className="h5-parts">
          {PARTS.map((p) => (
            <div key={p.k} className="h5-part">
              <p className="h5-tag">{p.k}</p>
              <h3>{p.t}</h3>
              <p>{p.d}</p>
            </div>
          ))}
        </div>
        <p className="h5-soon">Courses are coming next.</p>
      </section>

      <section className="h5-sec h5-split">
        <div className="h5-copy">
          <p className="h5-kick">The difference</p>
          <h2>Every booking is a sale. <em>We keep working the client.</em></h2>
          <p className="h5-lead">Most booking tools stop once the appointment is made. Marvberry treats every booking as a sale and keeps working the client afterwards.</p>
          <ul className="h5-knows">
            {KNOWS.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}
          </ul>
        </div>
        <div className="h5-pic"><img src="/home/clients.webp" alt="The clients page, with lifetime value, visit rhythm and referrals for each client" loading="lazy" width={2000} height={1373} /></div>
      </section>

      <section className="h5-sec h5-split h5-flip" id="studio">
        <div className="h5-copy">
          <p className="h5-kick">Design Studio</p>
          <h2>Beautiful without <em>hiring a designer.</em></h2>
          <p className="h5-lead">Start from a template, then make it yours right on the page.</p>
          <ul className="h5-knows">
            <li><b>Templates you can preview</b><span>See the whole page with your name on it before you choose.</span></li>
            <li><b>Move anything</b><span>Drag sections, resize them, and grab words to place them where you want.</span></li>
            <li><b>A phone version of its own</b><span>Adjust the phone without changing what you set on the computer.</span></li>
            <li><b>Motion and photo effects</b><span>Gentle drift, slow zoom, even a water ripple. One tap each.</span></li>
          </ul>
        </div>
        <div className="h5-pic"><img src="/home/templates.webp" alt="Templates on the Design page, each with a live preview" loading="lazy" width={2000} height={1373} /></div>
      </section>

      <section className="h5-sec h5-phone">
        <div className="h5-copy">
          <p className="h5-kick">On your phone</p>
          <h2>Run it all <em>from your phone.</em></h2>
          <p className="h5-lead">Today&rsquo;s appointments, who&rsquo;s next, new bookings and your money, with everything a thumb away.</p>
        </div>
        <div className="h5-pic h5-pic-phone"><img src="/home/booking-phone.webp" alt="The booking home on a phone" loading="lazy" width={760} height={1365} /></div>
      </section>

      <section className="h5-sec" id="how">
        <div className="h5-head">
          <p className="h5-kick">How it works</p>
          <h2>From yes <em>to your first booking.</em></h2>
        </div>
        <ol className="h5-steps four">
          {STEPS.map(([t, d], i) => (
            <li key={t}><span className="h5-num">0{i + 1}</span><h3>{t}</h3><p>{d}</p></li>
          ))}
        </ol>
      </section>

      <section className="h5-sec h5-price" id="price">
        <div className="h5-head">
          <p className="h5-kick">Pricing</p>
          <h2>Priced by where <em>your business is.</em></h2>
        </div>
        <div className="h5-jump">
          <div>
            <p className="h5-tag">Business Jumpstart &middot; first 20 stores</p>
            <p className="h5-amt">$9.99<span> a month</span></p>
            <p className="h5-note">Or $109 a year. Everything in Starter, at the founding price. When the 20 spots are gone, Starter is $29.</p>
          </div>
          <a href={START} className="h5-btn h5-btn-lg">Hold my spot</a>
        </div>
        <div className="h5-tiers">
          {TIERS.map((t) => (
            <div key={t.n} className={"h5-tier" + (t.best ? " best" : "")}>
              {t.best && <p className="h5-best">Best value</p>}
              <p className="h5-tag">{t.n}</p>
              <h3>{t.goal}</h3>
              <p className="h5-tamt">{t.m}<span> a month</span></p>
              <p className="h5-yr">or {t.y} a year &middot; {t.save}</p>
              <ul>{t.items.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
          ))}
        </div>
        <p className="h5-soon">Your own domain can be added to any plan. 30-day money back from your first payment.</p>
      </section>

      <section className="h5-sec h5-faq" id="questions">
        <div className="h5-head">
          <p className="h5-kick">Questions</p>
          <h2>Good to <em>know.</em></h2>
        </div>
        <div className="h5-qs">
          {FAQ.map(([q, a]) => (
            <details key={q}><summary>{q}<i aria-hidden /></summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      <section className="h5-last">
        <h2>Build a business, <em>not just a website.</em></h2>
        <p>20 spots at $9.99. We build your store with you.</p>
        <a href={START} className="h5-btn h5-btn-lg h5-btn-light">Hold my spot</a>
      </section>

      <footer className="h5-foot">
        <img src="/marvberry-wordmark.png" alt="Marvberry" />
        <nav aria-label="Footer"><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/login">Sign in</a></nav>
        <p>&copy; 2026 Marvberry</p>
      </footer>
    </div>
  )
}

const CSS = `
.h5{--ink:#1C1B1A;--soft:#6F6A63;--line:#E3DFD9;--bg:#FBFAF8;--sand:#F1EEE9;--gold:#B39762;background:var(--bg);color:var(--ink);font:300 17px/1.6 Jost,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.h5 *{box-sizing:border-box}.h5 img{max-width:100%;height:auto;display:block}
.h5 h1,.h5 h2,.h5 h3{font-family:"Cormorant Garamond",Georgia,serif;font-weight:400;margin:0;letter-spacing:-.01em}
.h5 em{font-style:italic}
.h5 a{color:inherit;text-decoration:none}
.h5-kick{margin:0 0 14px;font-size:12px;font-weight:500;letter-spacing:.22em;text-transform:uppercase;color:var(--gold)}
.h5-nav{position:sticky;top:0;z-index:50;display:flex;align-items:center;gap:32px;padding:16px clamp(20px,4vw,64px);background:rgba(251,250,248,.86);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-bottom:1px solid var(--line)}
.h5-logo img{height:26px;width:auto}
.h5-nav nav{display:flex;gap:28px;font-size:14.5px;color:var(--soft)}.h5-nav nav a:hover{color:var(--ink)}
.h5-nav-r{margin-left:auto;display:flex;align-items:center;gap:20px}
.h5-link{font-size:14.5px;color:var(--soft)}.h5-link:hover{color:var(--ink)}
.h5-btn{display:inline-flex;align-items:center;justify-content:center;background:var(--ink);color:#fff!important;border-radius:999px;padding:11px 22px;font-size:14px;font-weight:400;letter-spacing:.01em;transition:transform .2s,background .2s}
.h5-btn:hover{background:#000;transform:translateY(-1px)}
.h5-btn-lg{padding:16px 30px;font-size:15.5px}
.h5-btn-light{background:#FBFAF8;color:var(--ink)!important}.h5-btn-light:hover{background:#fff}
.h5-ghost{display:inline-flex;align-items:center;gap:8px;padding:16px 8px;font-size:15.5px;border-bottom:1px solid transparent}
.h5-ghost:hover{border-bottom-color:var(--ink)}
.h5-hero{padding:clamp(56px,9vw,120px) clamp(20px,4vw,64px) 0;text-align:center}
.h5-hero h1{font-size:clamp(46px,7.4vw,108px);line-height:1.02;max-width:16ch;margin:0 auto}
.h5-sub{max-width:640px;margin:26px auto 0;font-size:clamp(17px,1.5vw,20px);color:var(--soft)}
.h5-ctas{display:flex;gap:18px;justify-content:center;flex-wrap:wrap;margin-top:36px}
.h5-fine{margin:16px 0 0;font-size:13.5px;color:var(--soft)}
.h5-shot{max-width:1500px;margin:clamp(48px,6vw,88px) auto 0}
.h5-sec{padding:clamp(72px,10vw,140px) clamp(20px,4vw,64px);max-width:1560px;margin:0 auto}
.h5-head{text-align:center;margin:0 auto clamp(40px,5vw,72px);max-width:760px}
.h5 h2{font-size:clamp(36px,4.6vw,64px);line-height:1.05}
.h5-parts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border-top:1px solid var(--line)}
.h5-part{padding:32px 28px 8px 0;border-right:1px solid var(--line);margin-right:28px}
.h5-part:last-child{border-right:0;margin-right:0}
.h5-tag{margin:0 0 18px;font-size:12px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:var(--soft)}
.h5-part h3{font-size:28px;line-height:1.15;margin-bottom:12px}
.h5-part p{margin:0;color:var(--soft);font-size:16px}
.h5-split{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);gap:clamp(40px,6vw,96px);align-items:center}
.h5-flip .h5-copy{order:2}
.h5-lead{margin:20px 0 0;font-size:18px;color:var(--soft);max-width:520px}
.h5-knows{list-style:none;margin:36px 0 0;padding:0;border-top:1px solid var(--line)}
.h5-knows li{display:grid;gap:4px;padding:18px 0;border-bottom:1px solid var(--line)}
.h5-knows b{font-weight:500;font-size:16px}.h5-knows span{color:var(--soft);font-size:15.5px}
.h5-phone{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(40px,6vw,96px);align-items:center;background:var(--sand);max-width:none}
.h5-phone .h5-copy{justify-self:end;max-width:520px}
.h5-pic-phone{justify-self:start;max-width:380px}
.h5-steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(24px,3vw,48px)}
.h5-steps li{border-top:1px solid var(--ink);padding-top:24px}
.h5-num{font-size:13px;letter-spacing:.18em;color:var(--gold)}
.h5-steps h3{font-size:32px;line-height:1.12;margin:14px 0 10px}.h5-steps p{margin:0;color:var(--soft)}
.h5-plan{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(32px,5vw,80px);max-width:1040px;margin:0 auto;padding:clamp(32px,4vw,56px);border:1px solid var(--line);border-radius:28px;background:#fff}
.h5-amt{margin:0;font-family:"Cormorant Garamond",Georgia,serif;font-size:clamp(64px,7vw,96px);line-height:1}
.h5-amt span{font-family:Jost,sans-serif;font-size:17px;color:var(--soft)}
.h5-note{margin:12px 0 28px;color:var(--soft);font-size:15px}
.h5-plan ul{list-style:none;margin:0;padding:0;align-self:center}
.h5-plan li{padding:14px 0 14px 30px;border-bottom:1px solid var(--line);position:relative}
.h5-plan li:before{content:"";position:absolute;left:4px;top:23px;width:12px;height:6px;border-left:1.5px solid var(--ink);border-bottom:1.5px solid var(--ink);transform:rotate(-45deg)}
.h5-pillars{list-style:none;margin:0 auto;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(24px,3vw,48px);max-width:1240px}
.h5-pillars li{border-top:1px solid var(--ink);padding-top:24px}
.h5-pillars h3{font-size:32px;margin-bottom:10px}.h5-pillars p{margin:0;color:var(--soft)}
.h5-soon{margin:28px 0 0;text-align:center;font-size:14.5px;color:var(--soft)}
.h5-steps.four{grid-template-columns:repeat(4,minmax(0,1fr))}
.h5-jump{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:28px;max-width:1240px;margin:0 auto 24px;padding:clamp(28px,4vw,48px);border-radius:28px;background:var(--ink);color:#F4F2EE}
.h5-jump .h5-tag{color:#BDB8B0}.h5-jump .h5-amt span,.h5-jump .h5-note{color:#BDB8B0}.h5-jump .h5-note{margin:12px 0 0;max-width:560px}
.h5-jump .h5-btn{background:#FBFAF8;color:var(--ink)!important}
.h5-tiers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;max-width:1240px;margin:0 auto}
.h5-tier{position:relative;background:#fff;border:1px solid var(--line);border-radius:28px;padding:clamp(28px,3vw,40px)}
.h5-tier.best{border:1.5px solid var(--ink)}
.h5-best{position:absolute;top:-13px;left:clamp(28px,3vw,40px);margin:0;background:var(--ink);color:#fff;font-size:11.5px;letter-spacing:.08em;padding:5px 12px;border-radius:999px}
.h5-tier h3{font-size:30px;line-height:1.1}
.h5-tamt{margin:20px 0 0;font-family:"Cormorant Garamond",Georgia,serif;font-size:56px;line-height:1}
.h5-tamt span{font-family:Jost,sans-serif;font-size:15px;color:var(--soft)}
.h5-yr{margin:8px 0 0;font-size:13.5px;color:var(--soft)}
.h5-tier ul{list-style:none;margin:24px 0 0;padding:0;border-top:1px solid var(--line)}
.h5-tier li{padding:12px 0 12px 26px;border-bottom:1px solid var(--line);position:relative;font-size:15px}
.h5-tier li:before{content:"";position:absolute;left:3px;top:19px;width:10px;height:5px;border-left:1.5px solid var(--ink);border-bottom:1.5px solid var(--ink);transform:rotate(-45deg)}
.h5-qs{max-width:860px;margin:0 auto;border-top:1px solid var(--line)}
.h5-qs details{border-bottom:1px solid var(--line)}
.h5-qs summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;gap:24px;padding:24px 0;font-family:"Cormorant Garamond",Georgia,serif;font-size:26px}
.h5-qs summary::-webkit-details-marker{display:none}
.h5-qs summary i{position:relative;width:16px;height:16px;flex-shrink:0;margin-top:12px}
.h5-qs summary i:before,.h5-qs summary i:after{content:"";position:absolute;left:0;top:7px;width:16px;height:1.5px;background:var(--ink);transition:transform .25s}
.h5-qs summary i:after{transform:rotate(90deg)}.h5-qs details[open] summary i:after{transform:rotate(0)}
.h5-qs details p{margin:0 0 26px;color:var(--soft);max-width:680px}
.h5-last{background:var(--ink);color:#F4F2EE;text-align:center;padding:clamp(80px,10vw,140px) clamp(20px,4vw,64px)}
.h5-last h2{font-size:clamp(40px,5.4vw,76px);color:#F4F2EE}
.h5-last p{margin:18px 0 34px;color:#BDB8B0;font-size:18px}
.h5-foot{display:flex;align-items:center;gap:32px;flex-wrap:wrap;padding:32px clamp(20px,4vw,64px);border-top:1px solid var(--line);font-size:14px;color:var(--soft)}
.h5-foot img{height:20px;width:auto}.h5-foot nav{display:flex;gap:24px}.h5-foot p{margin:0 0 0 auto}
@media (max-width:1000px){
  .h5-nav nav{display:none}
  .h5-parts{grid-template-columns:repeat(2,minmax(0,1fr))}
  .h5-part:nth-child(2){border-right:0;margin-right:0}
  .h5-split,.h5-phone,.h5-plan{grid-template-columns:1fr}
  .h5-flip .h5-copy{order:0}
  .h5-phone .h5-copy{justify-self:start}.h5-pic-phone{justify-self:center}
  .h5-steps,.h5-steps.four,.h5-pillars,.h5-tiers{grid-template-columns:1fr}
  .h5-tiers{gap:32px}
}
@media (max-width:640px){
  .h5-nav{gap:12px}.h5-link{display:none}.h5-nav .h5-btn{padding:9px 16px;font-size:13px}
  .h5-parts{grid-template-columns:1fr}.h5-part{border-right:0;margin-right:0;border-bottom:1px solid var(--line);padding-bottom:28px}
  .h5-qs summary{font-size:22px}
  .h5-foot p{margin:0}
}
`
