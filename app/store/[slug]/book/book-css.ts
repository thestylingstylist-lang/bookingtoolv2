// The booking pages: quiet and editorial, lines not boxes, filling the screen.
export const BK_CSS = String.raw`
html,body{margin:0;background:#FBFAF8}
.bkp{min-height:100vh;color:#22201D;font:400 15px/1.6 Jost,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
.bkp a{color:inherit}
.bkp .bar{display:flex;align-items:center;justify-content:space-between;padding:22px clamp(20px,4vw,56px);border-bottom:1px solid #E4E0D9}
.bkp .bar .nm{font:400 26px/1 'Cormorant Garamond',serif;text-decoration:none}
.bkp .bar .bl{font-size:12px;letter-spacing:.2em;text-transform:uppercase;text-decoration:none;color:#8B867E}
.bkp .wrap{padding:clamp(28px,5vw,72px) clamp(20px,4vw,56px)}
.bkp h1{font:400 clamp(38px,5vw,64px)/1.05 'Cormorant Garamond',serif;margin:0 0 10px}
.bkp h2{font:400 28px/1.15 'Cormorant Garamond',serif;margin:0}
.bkp .k{font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:#8B867E;margin:0}
.bkp .mute{color:#8B867E}.bkp .small{font-size:12.5px}
.bkp .err{color:#9A3B2E;font-size:13.5px}
.bkp .menu{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr));gap:0 clamp(28px,5vw,80px);margin-top:36px}
.bkp .cat{margin-top:30px}
.bkp .cat>.k{padding-bottom:12px;border-bottom:1px solid #22201D}
.bkp .svc{display:flex;gap:18px;align-items:center;padding:22px 0;border-bottom:1px solid #E4E0D9}
.bkp .svc .t{flex:1;min-width:0}.bkp .svc .t b{display:block;font-weight:400;font-size:17px}.bkp .svc .t span{display:block;color:#8B867E;font-size:13.5px}
.bkp .svc .p{text-align:right;white-space:nowrap}.bkp .svc .p b{display:block;font:400 24px/1 'Cormorant Garamond',serif}.bkp .svc .p small{color:#8B867E;font-size:12px}
.bkp .btn{display:inline-block;padding:12px 22px;background:#22201D;color:#fff!important;text-decoration:none;font-size:13px;letter-spacing:.04em;border:0;cursor:pointer}
.bkp .btn.line{background:transparent;color:#22201D!important;border:1px solid #22201D}
.bk{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,34%);min-height:calc(100vh - 71px)}
.bk-main{min-width:0;padding:clamp(28px,5vw,72px) clamp(20px,4vw,72px)}
.bk-side{background:#F3F1ED;padding:clamp(28px,5vw,72px) clamp(20px,3vw,48px)}
.bk-side h2{margin:8px 0 6px}
.bk-line{display:flex;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid #E1DDD5;font-size:14px}.bk-line span:first-child{color:#8B867E}
.bk-tot{display:flex;justify-content:space-between;align-items:baseline;margin-top:22px}.bk-tot b{font:400 34px/1 'Cormorant Garamond',serif}
.bk-vip{display:inline-block;margin:10px 0 0;padding:3px 10px;background:#22201D;color:#fff;font-size:11px;letter-spacing:.12em;text-transform:uppercase}
.bk-steps{display:flex;gap:22px;list-style:none;padding:0;margin:0 0 34px;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#B1ACA3}.bk-steps .on{color:#22201D}
.bk-rise{animation:bk-up .45s cubic-bezier(.2,.7,.2,1)}
@keyframes bk-up{from{opacity:0;transform:translateY(24px)}}
@media (prefers-reduced-motion:reduce){.bk-rise{animation:none}}
.bk-who{display:flex;flex-wrap:wrap;gap:8px;margin:22px 0 6px}
.bk-who button,.bk-times button{border:1px solid #DAD6CE;background:transparent;padding:10px 16px;font:inherit;font-size:13.5px;color:#22201D;cursor:pointer}
.bk-who button.on,.bk-times button.on,.bk-days button.on{background:#22201D;border-color:#22201D;color:#fff}
.bk-days{display:flex;gap:6px;overflow-x:auto;margin:24px 0 8px;padding-bottom:6px;scrollbar-width:thin}
.bk-days button{flex:0 0 auto;width:64px;border:1px solid #E4E0D9;background:transparent;padding:10px 0;font:inherit;cursor:pointer;color:#22201D;display:grid;gap:2px}
.bk-days small{font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:inherit;opacity:.7}.bk-days b{font:400 24px/1 'Cormorant Garamond',serif}
.bk-times{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;margin:20px 0 30px;min-height:52px}
.bk-times p{grid-column:1/-1;margin:0}
.bk-dark{display:block;width:100%;max-width:420px;margin-top:10px;padding:16px;background:#22201D;color:#fff;border:0;font:inherit;font-size:14px;letter-spacing:.04em;cursor:pointer}.bk-dark:disabled{opacity:.4;cursor:default}
.bk-back,.bk-link{background:none;border:0;padding:0;margin-top:16px;font:inherit;font-size:13px;color:#8B867E;cursor:pointer;text-align:left}
.bk-link{color:#22201D;text-decoration:underline;text-underline-offset:4px;margin:6px 0 18px}
.bk .f{display:grid;gap:4px;max-width:520px;margin:0 0 18px}.bk .f span{font-size:11px;color:#8B867E}.bk .f .req{font-style:normal;color:#A4453A;margin-left:1px}
.bk .f input,.bk .f textarea{border:0;border-bottom:1px solid #CFCBC3;background:transparent;padding:9px 0;font:inherit;color:#22201D;outline:none;resize:vertical}.bk .f input:focus,.bk .f textarea:focus{border-bottom-color:#22201D}
.bk-friend{border:0;border-left:1px solid #22201D;padding:4px 0 4px 18px;margin:4px 0 20px;max-width:540px}.bk-friend legend{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#8B867E;padding:0;margin-bottom:12px}
.bk-card{max-width:520px;margin:22px 0 10px}
@media (max-width:820px){.bk{grid-template-columns:minmax(0,1fr);min-height:0}.bk-side{order:-1;padding-top:24px;padding-bottom:24px}}
`
