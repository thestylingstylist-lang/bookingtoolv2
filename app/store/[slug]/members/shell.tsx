// The members' side of a store, all one family: a quiet menu on the left, one soft colour, the clean fonts.
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"

type Props = { slug: string; name: string; logo?: string | null; on: "library" | "community" | "account"; member: boolean; who: string; children: React.ReactNode; groups?: { id: string; name: string }[]; group?: string | null }

export default function MemberShell({ slug, name, logo, on, member, who, children, groups = [], group = null }: Props) {
  const base = `/store/${slug}`
  const link = (k: Props["on"], href: string, label: string) => <a href={href} className={on === k ? "on" : ""}>{label}</a>
  return (
    <div className="mb">
      <aside className="mb-nav">
        <div className="mb-top">
          <a className="mb-mark" href={base}>{logo ? <img src={logo} alt={name} /> : name.split(/\s+/)[0]}</a>
          <a className="mb-home" href={base} aria-label="Back to the store" title="Back to the store"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 10.5 12 3.8l8.5 6.7" /><path d="M5.8 9v10.7h12.4V9" /><path d="M10 19.7v-5.2h4v5.2" /></svg></a>
        </div>
        <span className="mb-k">Members</span>
        <nav>
          {link("library", member ? `${base}/members?library=1` : `${base}/members`, member ? "Library" : "Join")}
          {member && (groups.length ? (
            // Community opens to show her groups underneath, like a folder.
            <details className="mb-groups" open={on === "community"}>
              <summary className={on === "community" && !group ? "on" : ""}><a href={`${base}/community`}>Community</a><span aria-hidden>▾</span></summary>
              {groups.map((g) => <a key={g.id} href={`${base}/community?g=${g.id}`} className={"mb-sub" + (group === g.id ? " on" : "")}>{g.name}</a>)}
            </details>
          ) : link("community", `${base}/community`, "Community"))}
          {link("account", `${base}/members/account`, "Account")}
        </nav>
        <div className="mb-me"><span>{who}</span><a href={`${base}/members/signout`}>Sign out</a><a href={base}>&larr; Back to the store</a></div>
      </aside>
      <main className="mb-main">{children}</main>
      <style>{MB_CSS}</style>
    </div>
  )
}

export const MB_CSS = `
.mb-groups summary{list-style:none;display:flex;align-items:center;justify-content:space-between;cursor:pointer}.mb-groups summary::-webkit-details-marker{display:none}.mb-groups summary span{font-size:11px;color:var(--mute);transition:transform .2s}.mb-groups:not([open]) summary span{transform:rotate(-90deg)}.mb-groups .mb-sub{display:block;padding-left:14px;font-size:13px;color:var(--mute)}.mb-groups .mb-sub.on{color:var(--ink)}.mb-groups summary.on a{color:var(--ink)}
html,body{margin:0;background:#FBFCF9}
.mb{--ink:#22201D;--mute:#8B867E;--line:#E4E2DC;min-height:100vh;display:grid;grid-template-columns:220px minmax(0,1fr);background:#FBFCF9;color:var(--ink);font:400 14px/1.55 Jost,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.mb *{box-sizing:border-box}
.mb a{color:inherit;text-decoration:none}
.mb .serif{font-family:"Cormorant Garamond",Georgia,serif;font-weight:400}
.mb .k,.mb-k{font:400 10.5px Jost,system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:var(--mute)}
.mb .mute{color:var(--mute)}
.mb-nav{position:sticky;top:0;height:100vh;padding:40px 30px;display:flex;flex-direction:column;gap:8px}
.mb-top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:44px}
.mb-mark{font:400 19px "Cormorant Garamond",Georgia,serif;letter-spacing:.24em;text-transform:uppercase}
.mb-home{display:grid;place-items:center;width:34px;height:34px;color:var(--mute);border-radius:50%;transition:color .2s,background .2s}
.mb-home:hover{color:var(--ink);background:#F0EEE9}
.mb-mark img{height:34px;width:auto;display:block}
.mb-nav nav{display:flex;flex-direction:column;gap:4px;margin-top:6px}
.mb-nav nav a{color:#A39E95;font-size:14px;padding:5px 0}
.mb-nav nav a.on,.mb-nav nav a:hover{color:var(--ink)}
.mb-me{margin-top:auto;display:flex;flex-direction:column;gap:4px;font-size:12.5px;color:var(--mute);word-break:break-all}
.mb-me span{color:var(--ink)}
.mb-main{min-width:0;padding:40px clamp(20px,4vw,56px) 80px 12px}
.mb .dark{display:inline-block;border:0;background:var(--ink);color:#fff;padding:14px 24px;font:500 11px Jost,system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;cursor:pointer;border-radius:0}
.mb .dark:disabled{opacity:.5}
.mb .line-btn{display:inline-block;border:1px solid var(--ink);background:none;color:var(--ink);padding:13px 22px;font:500 11px Jost,system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;cursor:pointer}
.mb .fld{display:block;width:100%;border:0;border-bottom:1px solid #CFCBC3;background:transparent;font:400 15px Jost,system-ui,sans-serif;color:var(--ink);padding:10px 0;outline:none;border-radius:0}
.mb .fld:focus{border-bottom-color:var(--ink)}
.mb label.f{display:block;margin-top:18px}
.mb label.f>span{display:block;font-size:11px;color:var(--mute)}
.mb .err{color:#9A3B2E;font-size:13px;margin:14px 0 0}
.mb .okmsg{color:#3E6B3A;font-size:13px;margin:14px 0 0}
.mb .live{display:flex;justify-content:space-between;align-items:center;gap:16px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:14px 0;margin-bottom:34px}
.mb .live i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#B5553F;margin-right:10px;animation:mbp 1.6s infinite}
@keyframes mbp{50%{opacity:.3}}
@media (max-width:860px){
  .mb{grid-template-columns:1fr}
  .mb-nav{position:sticky;top:0;z-index:30;height:auto;padding:16px 20px 0;background:rgba(251,252,249,.96);backdrop-filter:blur(8px);border-bottom:1px solid var(--line);gap:0}
  .mb-top{margin-bottom:8px}
  .mb-mark{font-size:16px}
  .mb-k,.mb-me{display:none}
  .mb-nav nav{flex-direction:row;gap:22px;margin:0;overflow-x:auto}
  .mb-nav nav a{padding:10px 0 12px;border-bottom:1.5px solid transparent}
  .mb-nav nav a.on{border-bottom-color:var(--ink)}
  .mb-main{padding:28px 20px 80px}
}
`
