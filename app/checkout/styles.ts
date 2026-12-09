// Checkout: a retail-style page in the homepage's look. Builds on the shared .mvr tokens.
export const CHECKOUT_CSS = String.raw`
.co main{max-width:1180px;padding-top:clamp(40px,7vh,80px)}
.co .cols{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:56px;align-items:start}
.co h1{font-size:clamp(36px,4vw,54px);margin-top:14px}
.co .sec{margin-top:40px}
.co .sec h2{margin:0 0 14px;font:400 12px/1 var(--mono);letter-spacing:.16em;text-transform:uppercase;color:var(--golddeep)}
.co .plans{display:grid;gap:10px}
.co .plan{display:grid;grid-template-columns:22px 1fr auto;gap:14px;align-items:start;padding:18px 18px;background:#fff;border:1px solid rgba(31,28,24,.14);cursor:pointer;transition:border-color .3s}
.co .plan.on{border-color:var(--ink);box-shadow:inset 0 0 0 1px var(--ink)}
.co .plan input{margin:4px 0 0;accent-color:#1F1C18;width:16px;height:16px}
.co .plan b{display:block;font:400 22px/1.2 var(--serif)}
.co .plan span{display:block;margin-top:4px;font:400 13px/1.5 var(--mono);color:var(--soft)}
.co .plan .pr{font:400 22px/1.2 var(--serif);text-align:right;white-space:nowrap}
.co .plan .pr small{display:block;font:400 12px var(--mono);color:var(--soft)}
.co .plan .pr s{color:var(--soft);font-size:15px;margin-right:6px}
.co .fields{display:grid;gap:12px}
.co .fields.two{grid-template-columns:1fr 1fr}
.co label.f{display:grid;gap:6px;font:400 12px var(--mono);letter-spacing:.06em;color:var(--soft)}
.co label.f input{height:50px;border:1px solid rgba(31,28,24,.18);background:#fff;padding:0 14px;font:400 16px var(--mono);color:var(--ink);border-radius:0}
.co .split{margin:0 0 12px;font:400 italic 21px/1.3 var(--serif)}
.co .pay{background:#fff;border:1px solid rgba(31,28,24,.14);padding:18px}
.co .buy{width:100%;height:58px;margin-top:28px;font-size:14px;letter-spacing:.2em;text-transform:uppercase}
.co .guar{margin:14px 0 0;text-align:center;font:400 14px/1.6 var(--mono);color:var(--ink)}
.co .fine{text-align:center}
.co .sum{position:sticky;top:28px;background:var(--char) url(/home/charcoal-grain.png) repeat;background-size:512px;color:var(--cream);padding:34px 32px 30px}
.co .sum .lab{color:var(--gold)}
.co .sum .it{display:flex;justify-content:space-between;gap:16px;margin-top:18px;padding-bottom:20px;border-bottom:1px solid rgba(243,237,226,.16)}
.co .sum .it b{display:block;font:400 28px/1.15 var(--serif)}
.co .sum .it span{display:block;margin-top:6px;font:400 13px/1.5 var(--mono);opacity:.75}
.co .sum .it .amt{font:400 26px var(--serif);white-space:nowrap}
.co .sum ul{list-style:none;margin:18px 0 0;padding:0}
.co .sum li{position:relative;padding:9px 0 9px 22px;font:400 17px/1.35 var(--serif)}
.co .sum li::before{content:"\2726";position:absolute;left:0;top:11px;color:var(--gold);font-size:11px}
.co .sum li small{display:block;font:400 12px/1.5 var(--mono);opacity:.65}
.co .sum .rows{margin-top:18px;padding-top:16px;border-top:1px solid rgba(243,237,226,.16);font:400 14px var(--mono)}
.co .sum .row{display:flex;justify-content:space-between;padding:6px 0;opacity:.85}
.co .sum .row.tot{margin-top:8px;padding-top:14px;border-top:1px solid rgba(243,237,226,.16);opacity:1;font:400 26px var(--serif)}
.co .sum .then{margin:10px 0 0;font:400 12px/1.6 var(--mono);opacity:.7}
.co .done{max-width:760px;text-align:center}
.co .done h1,.co .done .sub{margin-left:auto;margin-right:auto}
.co .done .btn{margin-top:34px}
@media(max-width:900px){
  .co .cols{grid-template-columns:1fr;gap:36px}
  .co .sum{position:static;order:-1;padding:26px 22px}
  .co .fields.two{grid-template-columns:1fr}
}
`
