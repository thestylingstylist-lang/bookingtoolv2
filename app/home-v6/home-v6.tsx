// Marvberry home page, v6: show what's possible first (the rotating hero, then real store pages
// scrolling past), then the words. Copy is the final homepage copy doc, in its order.
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/jost/300.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"
import HeroWords from "./hero-words"
import Globe6 from "./globe6"
import Plans, { type Plan } from "./plans"
import ProductTabs, { type Tab } from "./product-tabs"
import PayShip from "./pay-ship"
import PlanCheckout from "./plan-checkout"

const START = "#pricing"
// Turn on once the 1-minute tour video is in.
const SHOW_TOUR = false

const TABS: Tab[] = [
  { k: "Shop", h: "Give your customers something to take home.", line: "The products you recommend and the guides you\u2019ve made, in a shop that feels like part of your business.", img: "shop-grid", alt: "The Maison Ivy Studio shop, with its products" },
  { k: "Booking", h: "Turn your time into revenue.", line: "Let clients explore your services, book appointments and pay deposits directly from your website. Know who\u2019s coming in and who\u2019s due back.", img: "book", alt: "Booking a service at Maison Ivy Studio" },
  { k: "Coaching", h: "Build a business around what you know.", line: "Turn your expertise into paid programs, private sessions and group coaching. Manage your clients and get paid before your sessions begin.", img: "tpl-c-coach", alt: "A coaching page made with Marvberry" },
  { k: "Community", h: "Give your customers a reason to stay.", line: "Create a members-only space where people can connect, access exclusive content and become part of your brand through paid memberships.", img: "tpl-m-gather", alt: "A community page made with Marvberry" },
]

const KNOW = [
  ["Bring your customers back.", "See who\u2019s due for another appointment, who left something in their cart and which members haven\u2019t visited in a while. Know who to reach out to and why."],
  ["Get to know your best customers.", "Understand what your customers buy, how often they return and how much they spend. Recognize your most loyal clients and the people introducing others to your business."],
  ["Know what to sell more of.", "Discover your best-performing products and services, see what\u2019s growing in demand and make more informed decisions about what to stock, promote or introduce next."],
]

const PLANS: Plan[] = [
  { n: "Starter", goal: "Make your first sales", m: "$29", y: "$289", save: "Save $59", items: ["Your website, designed with you", "One part: booking, coaching, shop or community", "Payments straight to your bank", "Ready for Google and local search", "Every client\u2019s history and notes"] },
  { n: "Growth", goal: "Make it steady", m: "$59", y: "$589", save: "Save $119", best: true, items: ["Everything in Starter", "Two parts, working together", "VIPs, regulars and VIP prices", "Who\u2019s due back this week", "Session packages and memberships", "Unfinished checkouts, and why"] },
  { n: "Scale", goal: "Grow without more hours", m: "$129", y: "$1,289", save: "Save $259", items: ["Everything in Growth", "All parts in one place", "Your team, each with their own hours", "Management tab: when it\u2019s time to hire (coming)", "Lessons on marketing and selling (coming)", "Contract templates and books basics (coming)"] },
]

const FAQ = [
  ["Do I need to be good with technology?", "No. You change things by tapping them right on the page."],
  ["Is Marvberry right for someone just starting out?", "Marvberry is built for owners who already have customers and want to add their next way to earn."],
  ["Can I bring my existing customers, services and products?", "Yes. Upload your product file and customer list, or share your Acuity link."],
  ["How do I receive my payments, and who handles taxes?", "Payments go straight into your own account. You set and file your own taxes."],
  ["Can I manage more than one business?", "Yes. Sign in once, see every store, and switch between them. Each store keeps its own plan."],
  ["What happens if Marvberry isn\u2019t right for me?", "Ask for a refund within 30 days of your first payment. After 30 days, payments aren\u2019t refundable."],
]

const Shot = ({ src, alt, className = "" }: { src: string; alt: string; className?: string }) => (
  <figure className={"h6-shot " + className}><img src={`/home/v6/${src}.webp`} alt={alt} loading="lazy" /></figure>
)

export default function HomeV6() {
  return (
    <div className="h6">
      <style>{CSS}</style>
      <header className="h6-nav">
        <a href="/" className="h6-logo" aria-label="Marvberry home"><img src="/marvberry-wordmark.png" alt="Marvberry" /></a>
        <nav aria-label="Main"><a href="#products">Products</a><a href="#pricing">Pricing</a><a href="#questions">Questions</a></nav>
        <div className="h6-nav-r"><a href="/shop/login" className="h6-link">Sign in</a><a href={START} className="h6-btn h6-btn-sm h6-btn-ink">Start selling</a></div>
      </header>

      <main>
        {/* 01 Hero */}
        <section className="h6-hero" id="start">
          <h1>Give your customers more ways to <HeroWords /></h1>
          <p className="h6-hero-sub">From booking your services to shopping your products and joining your programs, create more ways for customers to experience your brand and more ways for your business to earn.</p>
          <a href={START} className="h6-btn h6-btn-lg">Start selling</a>
        </section>

        {/* Store pages on a turning half globe */}
        <Globe6 />

        {/* 02 Products */}
        <section className="h6-sec h6-what" id="products">
          <div className="h6-head">
            <h2>What else could you <em>be selling?</em></h2>
            <p className="h6-lead">You don&rsquo;t have to start another business to earn more. Add something new whenever you&rsquo;re ready.</p>
          </div>
          <ProductTabs tabs={TABS} />
        </section>

        {/* 03 Product demonstration — hidden until the tour video is recorded. */}
        {SHOW_TOUR && <section className="h6-sec h6-tour bg-charcoal" id="tour">
          <div className="h6-head">
            <h2>See how your next sale <em>comes together.</em></h2>
            <p className="h6-lead">From adding your first product to receiving your first payment, see how everything works together in one place.</p>
          </div>
          <div className="h6-tour-frame">
            <Shot src="products" alt="Products in the Maison Ivy Studio back office, where the tour starts" />
            <a href="#tour" className="h6-play" aria-label="Watch the 1-minute tour"><span aria-hidden /></a>
          </div>
          <p className="h6-tour-line">One minute. A real store. A real checkout. A real sale.</p>
          <a href="#tour" className="h6-btn h6-btn-lg">Watch the 1-minute tour</a>
        </section>}

        {/* 04 Business intelligence */}
        <section className="h6-sec bg-ivory" id="insights">
          <div className="h6-head wide">
            <h2>Knowing how much you&rsquo;ve made is one thing. <em>Knowing where your next sale could come from is another.</em></h2>
          </div>
          <div className="h6-know-pics">
            <Shot src="insights" alt="Insights in the Maison Ivy Studio back office" className="big" />
            <Shot src="clients" alt="Clients, with lifetime value and who they brought in" className="inset" />
          </div>
          <div className="h6-know">
            {KNOW.map(([h, t]) => <div key={h}><h3>{h}</h3><p>{t}</p></div>)}
          </div>
        </section>

        {/* 05 Business growth */}
        <section className="h6-sec h6-grow bg-white">
          <h2>You&rsquo;re good at what you do. <em>Let&rsquo;s grow the business behind it.</em></h2>
          <div className="h6-grow-cols">
            <p>You started your business because you had something valuable to offer. But growing it requires more than being great at what you do.</p>
            <p>Marvberry brings your sales, customers and business performance together, helping you understand what&rsquo;s working, where you&rsquo;re missing opportunities and what you can do next.</p>
          </div>
          <p className="h6-grow-end"><em>Spend less time figuring out your business and more time moving it forward.</em></p>
        </section>

        {/* 06 Payments and shipping */}
        <PayShip />

        {/* 07 Switching */}
        <section className="h6-sec h6-move" id="move">
          <h2>Bring your business <em>with you.</em></h2>
          <div className="h6-move-body">
            <p className="h6-lead">Coming from Shopify, Acuity or Wix? Bring your products, services, descriptions and prices over with ease.</p>
            <a href={START} className="h6-btn h6-btn-lg">Move to Marvberry</a>
          </div>
        </section>

        {/* 08 Pricing */}
        <section className="h6-sec bg-ivory" id="pricing">
          <div className="h6-head">
            <h2>Choose the plan <em>that&rsquo;s right for you.</em></h2>
            <p className="h6-guarantee">100% money-back guarantee.</p>
          </div>
          <Plans plans={PLANS} start={START} />
        </section>

        {/* 09 Questions */}
        <section className="h6-sec h6-faq" id="questions">
          <h2>A few things you <em>might want to know.</em></h2>
          <div className="h6-qs">
            {FAQ.map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>

        {/* 10 Closing */}
        <section className="h6-close bg-charcoal">
          <h2>Ready for your <em>next way to earn?</em></h2>
          <p>There&rsquo;s more revenue in the business you&rsquo;ve already built.</p>
          <a href={START} className="h6-btn h6-btn-lg">Start selling</a>
        </section>
      </main>

      <PlanCheckout stripeKey={process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY ?? ""} />
      <footer className="h6-foot bg-charcoal">
        <img src="/marvberry-wordmark.png" alt="Marvberry" />
        <nav aria-label="Footer"><a href="/terms">Terms</a><a href="/privacy">Privacy</a><a href="/shop/login">Sign in</a></nav>
        <p>&copy; 2026 Marvberry</p>
      </footer>
    </div>
  )
}

const CSS = `
.h6{--ink:#1A1A1A;--soft:#6B655C;--line:#ECE9E4;--green:#FCFC04;--green-ink:#1A1A1A;overflow-x:clip;background:#fff;color:var(--ink);font:300 17px/1.65 Jost,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.h6{--ivory:#F7F4EF;--charcoal:#1C1B19}
.bg-ivory,.bg-charcoal{box-shadow:0 0 0 100vmax var(--b);clip-path:inset(0 -100vmax);background:var(--b)}
.bg-ivory{--b:var(--ivory)}
.bg-charcoal{--b:var(--charcoal);color:#fff}
.bg-charcoal h2,.bg-charcoal h3,.bg-charcoal p{color:#fff!important}
.bg-charcoal em{color:var(--green)!important}
.bg-charcoal .h6-lead,.bg-charcoal.h6-foot,.bg-charcoal.h6-foot a{color:#CFC9BF!important}
.h6-foot.bg-charcoal{border-top:0}.h6-foot.bg-charcoal img{filter:brightness(0) invert(1)}

.h6-ps{background:var(--ivory)}
.h6-globe{background:linear-gradient(#fff 0,#fff 30vh,var(--ivory) 30vh)}
.h6 *{box-sizing:border-box}.h6 img{display:block;max-width:100%;height:auto}
.h6 a{color:inherit;text-decoration:none}
.h6 h1,.h6 h2,.h6 h3{font-family:"Cormorant Garamond",Georgia,serif;font-weight:400;margin:0;letter-spacing:-.012em}
.h6 em,.h6-word{font-style:italic;color:var(--ink)}
.h6-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.h6-kick{margin:0 0 14px;font-size:12px;font-weight:500;letter-spacing:.22em;text-transform:uppercase;color:var(--soft)}
.h6-btn{font:inherit;border:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;background:var(--green);color:var(--ink)!important;border-radius:999px;padding:12px 24px;font-size:14.5px;font-weight:400;letter-spacing:.01em;transition:transform .2s,filter .2s}
.h6-btn:hover{filter:brightness(.95);transform:translateY(-1px)}
.h6-btn-ink{background:var(--ink);color:#fff!important}
.h6-btn-lg{padding:20px 46px;font-size:15px;font-weight:500;letter-spacing:.16em;text-transform:uppercase}.h6-btn-sm{padding:10px 20px;font-size:14px}
.h6-nav{position:sticky;top:0;z-index:50;display:flex;align-items:center;gap:36px;padding:16px clamp(20px,4vw,64px);background:rgba(255,255,255,.88);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
.h6-logo img{height:26px;width:auto}
.h6-nav nav{display:flex;gap:28px;font-size:14.5px;color:var(--soft)}.h6-nav nav a:hover{color:var(--ink)}
.h6-nav-r{margin-left:auto;display:flex;align-items:center;gap:22px}.h6-link{font-size:14.5px;color:var(--soft)}
.h6-hero{min-height:calc(86vh - 64px);display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:40px clamp(20px,4vw,64px) 8px}
.h6-hero h1{font-size:clamp(30px,3.6vw,56px);line-height:1.1;max-width:none;text-wrap:balance}
.h6-words{display:block;position:relative;font-size:2.5em;line-height:1.05;height:1.18em;overflow:hidden;margin-top:.04em}
.h6-word{display:inline-block;white-space:nowrap}
.h6-caret{display:inline-block;width:2px;height:.82em;margin-left:.06em;vertical-align:-.04em;background:var(--ink);animation:h6blink 1s steps(1) infinite}
@keyframes h6blink{50%{opacity:0}}
.h6-what{--deep:var(--green)}
.h6-tabs{display:flex;justify-content:space-between;max-width:900px;margin:0 auto clamp(56px,7vw,96px);padding:0 clamp(0px,2vw,24px)}
.h6-tabs button{font:inherit;font-family:"Cormorant Garamond",Georgia,serif;font-size:clamp(22px,2.2vw,32px);color:var(--soft);background:none;border:0;padding:0 0 10px;cursor:pointer;border-bottom:1.5px solid transparent;transition:color .2s,border-color .2s}
.h6-tabs button:hover{color:var(--ink)}
.h6-tabs button.on{color:var(--ink);border-bottom-color:var(--deep)}
.h6-tab-panel{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,7fr);gap:clamp(40px,6vw,104px);align-items:center;animation:h6fade .5s ease both}
@keyframes h6fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.h6-tab-copy h3{font-size:clamp(32px,3.2vw,50px);line-height:1.08;margin-bottom:22px}
.h6-tab-copy p{margin:0;font-size:clamp(17px,1.4vw,20px);color:var(--ink)}
.h6-tab-pic{width:100%;aspect-ratio:16/10;object-fit:cover;object-position:top}
.h6-tab-pic[src*="shop-grid"]{aspect-ratio:auto}
@media (max-width:900px){.h6-tab-panel{grid-template-columns:1fr}.h6-tabs button{font-size:20px}}
@media (prefers-reduced-motion:reduce){.h6-tab-panel{animation:none}}
.h6-globe{position:relative;height:300vh}
.h6-globe-pin{position:sticky;top:0;height:100vh;overflow:hidden}
.h6-globe-stage{position:absolute;inset:0;top:-14vh;bottom:18vh;perspective:2000px;perspective-origin:50% 40%;display:flex;align-items:center;justify-content:center}
.h6-globe-ball{position:relative;width:0;height:0;scale:.74;transform-style:preserve-3d;will-change:transform}
.h6-globe-tile{position:absolute;left:-430px;top:-269px;width:860px;height:538px;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:10px;overflow:hidden;box-shadow:0 18px 40px -18px rgba(28,27,26,.35);background:#EEEAE4}
.h6-globe-tile img{display:block;width:100%;height:100%;object-fit:cover}
.h6-globe-track{position:absolute;left:clamp(20px,4vw,64px);right:clamp(20px,4vw,64px);bottom:8vh;height:3px;background:var(--line);border-radius:2px;overflow:hidden}
.h6-globe-line{height:100%;background:var(--green);transform-origin:left;transform:scaleX(0)}
@media (max-width:1000px){.h6-globe-ball{scale:.56}}
@media (max-width:640px){.h6-globe{height:260vh}.h6-globe-ball{scale:.36}}
@keyframes h6drop{from{opacity:0;transform:translateY(-.55em)}to{opacity:1;transform:none}}
.h6-hero-sub{max-width:760px;margin:30px auto 40px;font-size:clamp(18px,1.7vw,24px);line-height:1.55;color:var(--ink)}
.h6-reel{position:relative;height:280vh}
.h6-reel-pin{position:sticky;top:0;height:100vh;overflow:hidden;display:flex;flex-direction:column;justify-content:center;gap:clamp(28px,4vh,44px)}
.h6-reel-row{display:flex;gap:clamp(18px,2vw,32px);padding:0 clamp(20px,4vw,64px);width:max-content;will-change:transform}
.h6-reel-page{position:relative;flex:none;height:min(66vh,640px);aspect-ratio:4/5;overflow:hidden;border-radius:10px;background:#F4F2EF;box-shadow:0 30px 60px -34px rgba(28,27,26,.45),0 0 0 1px rgba(28,27,26,.05)}
.h6-reel-page img{width:100%;height:100%;object-fit:cover;object-position:top}
.h6-reel-page::after{content:"";position:absolute;left:0;right:0;bottom:0;height:42%;background:linear-gradient(rgba(255,255,255,0),#fff 92%)}
.h6-reel-track{margin:0 clamp(20px,4vw,64px);height:3px;background:var(--line);border-radius:2px;overflow:hidden}
.h6-reel-line{height:100%;background:var(--green);transform-origin:left;transform:scaleX(0)}
.h6-sec{padding:clamp(88px,12vw,168px) clamp(20px,5vw,80px) clamp(120px,14vw,208px);max-width:1440px;margin:0 auto}
.h6-head{max-width:980px;margin:0 auto clamp(56px,7vw,96px);text-align:center}.h6-head.wide{max-width:1100px}
.h6 h2{font-size:clamp(26px,2.6vw,40px);line-height:1.15;text-wrap:balance}
.h6 h2 em{display:table;margin:.06em auto 0;font-size:2.1em;line-height:1.02}
.h6-move h2 em,.h6-faq h2 em{margin-left:0}
.h6 h3,.h6-lead{text-wrap:pretty}
.h6-lead{margin:28px auto 0;max-width:720px;font-size:clamp(18px,1.6vw,23px);line-height:1.55;color:var(--ink)}
.h6-spread{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,4fr);gap:clamp(32px,6vw,104px);align-items:center;margin-bottom:clamp(88px,11vw,160px)}
.h6-spread.flip{grid-template-columns:minmax(0,4fr) minmax(0,7fr)}.h6-spread.flip .h6-spread-pics{order:2}
.h6-spread-pics{position:relative;padding-bottom:clamp(28px,5vw,72px)}
.h6-shot{margin:0;border-radius:10px;overflow:hidden;box-shadow:0 34px 70px -40px rgba(28,27,26,.5),0 0 0 1px rgba(28,27,26,.05);background:#F4F2EF}
.h6-shot img{width:100%}
.h6-shot.tall{aspect-ratio:16/11}.h6-shot.tall img{height:100%;object-fit:cover;object-position:top}
.h6-shot.inset{position:absolute;width:44%;right:-4%;bottom:0}
.h6-spread.flip .h6-shot.inset{right:auto;left:-4%}
.h6-spread-copy{position:relative;z-index:2;margin-left:-9%}.h6-spread.flip .h6-spread-copy{margin-left:0;margin-right:-9%;text-align:right}
.h6-spread-copy h3{font-size:clamp(34px,3.6vw,58px);line-height:1.04;margin-bottom:22px}
.h6-spread-copy p{font-size:clamp(17px,1.4vw,20px);color:var(--ink)!important}
.h6-spread-copy p{margin:0;color:var(--soft)}.h6-spread-copy .h6-kick{color:var(--green-ink)}
.h6-tour{text-align:center}
.h6-tour-frame{position:relative;max-width:1180px;margin:0 auto}
.h6-play{position:absolute;inset:0;display:grid;place-items:center}
.h6-play span{width:clamp(72px,8vw,104px);height:clamp(72px,8vw,104px);border-radius:50%;background:var(--green);box-shadow:0 20px 40px -16px rgba(28,27,26,.4);position:relative}
.h6-play span::after{content:"";position:absolute;left:54%;top:50%;transform:translate(-50%,-50%);border-left:18px solid var(--ink);border-top:11px solid transparent;border-bottom:11px solid transparent}
.h6-tour-line{font-family:"Cormorant Garamond",Georgia,serif;font-style:italic;font-size:clamp(22px,2.2vw,30px);margin:48px 0 28px}
.h6-know-pics{position:relative;max-width:1240px;margin:0 auto;padding-bottom:clamp(40px,6vw,96px)}
.h6-know-pics .h6-shot.big{width:88%}.h6-know-pics .h6-shot.big img{aspect-ratio:1600/1000;object-fit:cover;object-position:top}
.h6-know-pics .h6-shot.inset{width:42%;right:0}
.h6-know{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(28px,4vw,64px);max-width:1240px;margin:clamp(56px,7vw,96px) auto 0}
.h6-know h3{font-size:clamp(24px,2.1vw,30px);margin-bottom:12px;padding-top:22px;border-top:1px solid var(--ink)}
.h6-know p{margin:0;color:var(--soft)}
.h6-grow{text-align:center;max-width:1100px}
.h6-grow h2{font-size:clamp(28px,3vw,46px)}
.h6-grow-cols{display:grid;grid-template-columns:1fr 1fr;gap:clamp(28px,4vw,64px);text-align:left;max-width:960px;margin:clamp(48px,6vw,80px) auto 0;font-size:clamp(18px,1.5vw,21px);color:var(--ink)}
.h6-grow-cols p{margin:0}
.h6-grow-end{margin:clamp(48px,6vw,72px) 0 0;font-family:"Cormorant Garamond",Georgia,serif;font-size:clamp(26px,2.6vw,36px);line-height:1.25}
.h6-ps{position:relative;height:300vh}
.h6-ps.still{height:auto;padding:clamp(88px,12vw,168px) 0 0;display:grid;gap:clamp(72px,9vw,128px)}
.h6-ps-pin{position:sticky;top:0;height:100vh;display:flex;align-items:center;overflow:hidden}
.h6-ps-row{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,7fr);gap:clamp(40px,6vw,104px);align-items:center;width:100%;max-width:1440px;margin:0 auto;padding:0 clamp(20px,5vw,80px)}
.h6-ps-copy{position:relative;min-height:12em}
.h6-ps-words{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;opacity:0;transform:translateY(14px);transition:opacity .6s ease,transform .6s ease}
.h6-ps-words.on{opacity:1;transform:none}
.h6-ps.still .h6-ps-copy{min-height:0}
.h6-ps-copy h2{font-size:clamp(36px,3.8vw,60px)!important;line-height:1.06;margin-bottom:22px}
.h6-ps-copy p{margin:0;font-size:clamp(17px,1.4vw,20px);color:var(--ink);max-width:420px}
.h6-ps-stack{position:relative;aspect-ratio:3/2}
.h6-print{position:absolute;inset:0;background:#fff;padding:clamp(8px,1vw,14px);box-shadow:0 1px 2px rgba(28,27,26,.08),0 22px 44px -20px rgba(28,27,26,.32);transform-origin:50% 60%;will-change:transform,opacity}
.h6-print img{width:100%;height:100%;object-fit:cover}
.h6-print.top{transform:rotate(-2.5deg);z-index:2;backface-visibility:hidden}
.h6-print.under{transform:translate3d(3%,4%,0) rotate(3deg) scale(.95);z-index:1}
.h6-ps.still .h6-print{position:relative;transform:rotate(-1.5deg)}
@media (max-width:900px){.h6-ps-row{grid-template-columns:1fr;gap:28px}.h6-ps-copy{min-height:9em;text-align:center}.h6-ps-copy p{margin:0 auto}.h6-ps-stack{width:88%;margin:0 auto}}
.h6-ways{display:grid;grid-template-columns:1fr 1fr;gap:clamp(40px,7vw,120px);max-width:1180px;margin:0 auto}
.h6-names{margin:0 0 28px;font-family:"Cormorant Garamond",Georgia,serif;font-size:clamp(30px,3.4vw,52px);line-height:1.1;padding-bottom:28px;border-bottom:1px solid var(--line)}
.h6-names i{font-style:normal;color:var(--soft)}
.h6-ways h3{font-size:clamp(24px,2.1vw,30px);margin-bottom:12px}.h6-ways p:not(.h6-names){margin:0;color:var(--soft)}
.h6-move{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);gap:clamp(40px,7vw,120px);align-items:start}
.h6-move h2{font-size:clamp(28px,3vw,46px)}
.h6-move-body .h6-lead{margin:0 0 22px;max-width:none}.h6-move-body p{margin:0 0 18px;color:var(--soft)}
.h6-move-days{font-family:"Cormorant Garamond",Georgia,serif;font-size:clamp(26px,2.5vw,34px);color:var(--ink)!important;margin:30px 0 30px!important}
.h6-jump-line{margin:20px 0 0;font-size:15px;color:var(--ink)}
.h6-sw{display:flex;width:max-content;margin:0 auto 48px;padding:4px;border:1px solid var(--line);border-radius:999px}
.h6-sw button{font:inherit;font-size:14.5px;border:0;background:none;color:var(--soft);padding:10px 24px;border-radius:999px;cursor:pointer}
.h6-sw button[aria-pressed=true]{background:var(--ink);color:#fff}
.h6-jump{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:28px;max-width:1240px;margin:0 auto 24px;padding:clamp(28px,4vw,48px);border-radius:28px;background:var(--charcoal);color:#fff}
.h6-jump .h6-tag,.h6-jump .h6-amt span,.h6-jump-note{color:#CFC9BF}.h6-jump-note{margin:12px 0 0;max-width:560px}
.h6-tag{margin:0;font-size:12px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:var(--soft)}
.h6-tiers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;max-width:1240px;margin:0 auto}
.h6-tier{position:relative;background:#fff;border:1px solid var(--line);border-radius:28px;padding:clamp(28px,3vw,40px)}
.h6-tier.best{border:1.5px solid var(--ink)}
.h6-tier{display:flex;flex-direction:column}.h6-tier ul{flex:1}
.h6-tier-btn{margin-top:28px;width:100%}
.h6-best{position:absolute;top:-13px;left:clamp(28px,3vw,40px);margin:0;background:var(--green);color:var(--ink);font-weight:500;font-size:11.5px;letter-spacing:.08em;padding:5px 12px;border-radius:999px}
.h6-tier h3{font-size:30px;line-height:1.1;margin-top:10px}
.h6-amt{margin:20px 0 0;font-family:Jost,system-ui,sans-serif;font-weight:300;font-size:46px;line-height:1;letter-spacing:-.03em;font-variant-numeric:lining-nums tabular-nums}
.h6-amt span{font-size:15px;letter-spacing:0;color:var(--soft)}
.h6-yr{margin:8px 0 0;font-size:13.5px;color:var(--soft)}
.h6-tier ul{list-style:none;margin:24px 0 0;padding:0;border-top:1px solid var(--line)}
.h6-tier li{padding:12px 0 12px 26px;border-bottom:1px solid var(--line);position:relative;font-size:15px}
.h6-tier li:before{content:"";position:absolute;left:3px;top:19px;width:10px;height:5px;border-left:1.5px solid var(--ink);border-bottom:1.5px solid var(--ink);transform:rotate(-45deg)}
@media (max-width:900px){.h6-tiers{grid-template-columns:1fr;gap:32px}}
.h6-guarantee{margin:14px 0 0;font-size:13px;font-weight:500;letter-spacing:.18em;text-transform:uppercase;color:var(--ink)}
.h6-faq{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,7fr);gap:clamp(40px,7vw,120px);align-items:start}
.h6-qs{border-top:1px solid var(--ink)}
.h6-qs details{border-bottom:1px solid var(--line);padding:22px 0}
.h6-qs summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:24px;font-family:"Cormorant Garamond",Georgia,serif;font-size:clamp(22px,1.9vw,27px);line-height:1.25}
.h6-qs summary::-webkit-details-marker{display:none}
.h6-qs summary::after{content:"+";font-family:Jost,sans-serif;font-weight:300;color:var(--soft)}
.h6-qs details[open] summary::after{content:"\\2212"}
.h6-qs details p{margin:12px 0 0;color:var(--soft);max-width:640px}
.h6-close{text-align:center;padding:clamp(120px,15vw,220px) clamp(20px,5vw,80px)}
.h6-close h2{font-size:clamp(28px,3.2vw,48px);line-height:1.1}
.h6-close p{margin:28px 0 40px;font-size:clamp(18px,1.6vw,23px);color:var(--ink)}
.h6-foot{display:flex;align-items:center;gap:32px;padding:32px clamp(20px,4vw,64px);border-top:1px solid var(--line);font-size:14px;color:var(--soft)}
.h6-foot img{height:22px;width:auto}.h6-foot nav{display:flex;gap:24px}.h6-foot p{margin:0 0 0 auto}
@media (max-width:900px){
  .h6-nav nav{display:none}
  .h6-spread,.h6-spread.flip,.h6-move,.h6-faq{grid-template-columns:1fr}.h6-spread.flip .h6-spread-pics{order:0}
  .h6-spread-copy,.h6-spread.flip .h6-spread-copy{margin:-18% 0 0;text-align:left;padding-left:6%}
  .h6-know,.h6-ways,.h6-grow-cols{grid-template-columns:1fr}
  .h6-know-pics .h6-shot.big{width:92%}
  .h6-shot.inset,.h6-spread.flip .h6-shot.inset{right:0;left:auto;width:46%}
}
@media (max-width:560px){.h6-nav-r .h6-link{display:none}.h6-reel{height:240vh}.h6-reel-page{height:56vh}.h6-foot{flex-wrap:wrap}.h6-foot p{margin:0}}
@media (prefers-reduced-motion:reduce){.h6-caret{display:none}.h6-btn{transition:none}}
`
