// Marvberry's own cart, checkout and thank-you: calm, editorial, one soft colour. Shared by every store.
export const CO_CSS = `
.co{--ink:#22201D;--mute:#8B867E;--line:#E7E4DE;--side:#F2F1EC;--bg:#FBFCF9;font:400 14px/1.55 Jost,system-ui,sans-serif;color:var(--ink);-webkit-font-smoothing:antialiased;text-align:left}
.co *{box-sizing:border-box}
.co a{color:inherit;text-decoration:none}
.co .serif{font-family:"Cormorant Garamond",Georgia,serif;font-weight:400}
.co .k{font:400 10.5px Jost,system-ui,sans-serif;letter-spacing:.22em;text-transform:uppercase;color:var(--mute)}
.co .mute{color:var(--mute)}
.co .dark{display:block;width:100%;border:0;background:var(--ink);color:#fff;text-align:center;padding:17px 20px;font:500 11.5px Jost,system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;cursor:pointer;transition:opacity .2s}
.co .dark:disabled{opacity:.45;cursor:default}
.co .line-btn{display:inline-block;border:1px solid var(--ink);background:none;color:var(--ink);padding:15px 26px;font:500 11.5px Jost,system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;cursor:pointer;white-space:nowrap}
.co .fld{display:block;width:100%;border:0;border-bottom:1px solid #CFCBC3;background:transparent;font:400 15px Jost,system-ui,sans-serif;color:var(--ink);padding:10px 0;outline:none;border-radius:0}
.co .fld:focus{border-bottom-color:var(--ink)}
.co .fld::placeholder{color:#A9A49B}
.co label.f{display:block;margin-top:18px}
.co label.f>span{display:block;font-size:11px;color:var(--mute)}
.co .err{color:#9A3B2E;font-size:13px;margin:14px 0 0}
.co .row{display:flex;justify-content:space-between;gap:16px;padding:7px 0}
.co .tot{display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid #D9D6CF;padding-top:18px;margin-top:auto}
.co .tot b{font:400 32px "Cormorant Garamond",Georgia,serif}
.co .mi{display:grid;grid-template-columns:48px 1fr auto;gap:14px;align-items:center;padding:11px 0;border-bottom:1px solid #E4E2DC}
.co .mi img,.co .mi .ph{width:48px;height:58px;object-fit:cover;background:#E7E4DE;display:block}
.co .mi b{font:400 17px/1.2 "Cormorant Garamond",Georgia,serif;display:block}
.co .mi small{color:var(--mute);font-size:11.5px}
.co .inl{border:0;border-bottom:1px solid transparent;background:transparent;font:inherit;color:var(--ink);text-align:right;width:110px;outline:none;padding:2px 0}
.co .inl:focus{border-bottom-color:var(--ink)}
.co .inl::placeholder{color:#A9A49B}
.co .money{display:inline-flex;align-items:baseline;gap:2px;border-bottom:1px solid #CFCBC3}
.co .money input{width:64px;border:0;background:transparent;font:inherit;color:var(--ink);outline:none;padding:4px 0}
@keyframes co-fade{from{opacity:0}}
@keyframes co-slide{from{transform:translateX(40px);opacity:.4}}
@keyframes co-rise{from{opacity:0;transform:translateY(18px)}}
.co .rise{animation:co-rise .8s cubic-bezier(.2,.7,.2,1) both}
@media (prefers-reduced-motion:reduce){.co .rise,.co.cart,.co.cart .sheet{animation:none}}

/* the cart: slides out across most of the screen, the store dimmed behind it */
.co.cart{position:fixed;inset:0;z-index:70;display:flex;justify-content:flex-end;background:rgba(24,20,16,.5);animation:co-fade .3s ease}
.co.cart .sheet{width:min(1180px,80vw);height:100%;display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,36%);background:var(--bg);animation:co-slide .45s cubic-bezier(.2,.7,.2,1)}
.co.cart .list{padding:44px clamp(24px,4vw,56px);overflow:auto}
.co.cart .sum{background:var(--side);padding:40px clamp(24px,3vw,40px);display:flex;flex-direction:column;overflow:auto}
.co.cart .x{align-self:flex-end;background:none;border:0;font-size:22px;line-height:1;color:var(--mute);cursor:pointer;width:40px;height:40px;margin:-10px -10px 0 0}
.co.cart .x.sm{display:none;margin:0}
.co.cart h1{font:400 clamp(40px,4.4vw,56px)/1 "Cormorant Garamond",Georgia,serif;margin:16px 0 0}
.co.cart .th,.co.cart .it{display:grid;grid-template-columns:minmax(0,1fr) 110px 120px 28px;gap:16px;align-items:center}
.co.cart .th{margin-top:34px;padding-bottom:10px;border-bottom:1px solid var(--line)}
.co.cart .it{padding:20px 0;border-bottom:1px solid var(--line)}
.co.cart .it .who{display:flex;gap:18px;align-items:center;min-width:0}
.co.cart .it img,.co.cart .it .ph{width:70px;height:84px;object-fit:cover;flex:none;background:#E7E4DE}
.co.cart .it b{display:block;font:400 21px/1.2 "Cormorant Garamond",Georgia,serif}
.co.cart .it .pr{text-align:right}
.co.cart .it .rm{background:none;border:0;color:var(--mute);font-size:18px;cursor:pointer;padding:0;width:28px;height:28px}
.co.cart .sum h2{font:400 24px "Cormorant Garamond",Georgia,serif;margin:6px 0 20px}
.co.cart .sum .opt{border-top:1px solid #E1DED7;margin-top:18px;padding-top:10px}
.co.cart .sum .opt .row{align-items:center}
@media (max-width:900px){
  .co.cart .sheet{width:100%;grid-template-columns:1fr;overflow:auto}
  .co.cart .list,.co.cart .sum{overflow:visible}
  .co.cart .th{display:none}
  .co.cart .it{grid-template-columns:minmax(0,1fr) auto 28px}
  .co.cart .it .ty{display:none}
  .co.cart .x.sm{display:block}
  .co.cart .x.lg{display:none}
}

/* checkout and thank-you pages */
.co.page{min-height:100vh;display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,34%);background:var(--bg)}
.co.page .main{padding:44px 6vw 60px;display:flex;flex-direction:column;min-width:0}
.co.page .side{background:var(--side);padding:44px clamp(24px,3vw,40px);display:flex;flex-direction:column;position:sticky;top:0;height:100vh;overflow:auto}
.co.page .side h2{font:400 24px "Cormorant Garamond",Georgia,serif;margin:0}
.co.page .top{display:flex;justify-content:space-between;align-items:center;gap:20px}
.co .mark{font:400 20px "Cormorant Garamond",Georgia,serif;letter-spacing:.22em;text-transform:uppercase}
.co .mark img{height:34px;width:auto;display:block}
.co.page .body{display:grid;grid-template-columns:160px minmax(0,540px);margin-top:9vh}
.co.page .steps{display:flex;gap:6px;margin-top:14px}
.co.page .steps i{width:26px;height:2px;background:#D9D6CF}
.co.page .steps i.on{background:var(--ink)}
.co.page h1{font:400 clamp(32px,3.2vw,42px)/1.15 "Cormorant Garamond",Georgia,serif;margin:0 0 8px}
.co.page .two{display:grid;grid-template-columns:2fr 1fr 1fr;gap:20px}
.co .ship-opts{display:grid;gap:8px;margin:0 0 30px}
.co .ship-opts .k{margin-bottom:6px}
.co .ship-opt{display:flex;align-items:center;gap:12px;border-bottom:1px solid #E1DED7;padding:12px 0;cursor:pointer;font-size:14px}
.co .ship-opt input{width:16px;height:16px;accent-color:#22201D;flex:none}
.co .ship-opt span{flex:1}
.co .ship-opt small{color:#8B867E}
.co .ship-opt b{font-weight:400}
.co.page .pay{margin-top:26px}
.co.page .back{background:none;border:0;padding:0;margin-top:18px;color:var(--mute);font:inherit;cursor:pointer}
.co.page .ty h1{font-size:clamp(40px,4.6vw,58px);line-height:1.08;margin:14px 0 16px}
.co.page .ty .foot{margin-top:auto;padding-top:40px;display:flex;justify-content:space-between;align-items:flex-end;gap:28px;flex-wrap:wrap}
.co.page .ty .foot p{max-width:340px;color:#5D5953;font-size:13.5px;margin:0}
.co.page .ty .acts{display:flex;gap:12px;flex-wrap:wrap}
.co.page .ty .acts .dark{display:inline-block;width:auto;padding:15px 26px;white-space:nowrap}
@media (max-width:900px){
  .co.page{grid-template-columns:1fr}
  .co.page .side{position:static;height:auto}
  .co.page .body{grid-template-columns:1fr;gap:14px;margin-top:40px}
  .co.page .two{grid-template-columns:1fr 1fr}
  .co.page .two>:first-child{grid-column:1/-1}
}

/* checkout carried on inside the cart's slide-out */
.co.cart .sheet.pg{overflow:hidden}
.co.cart .pg .main{padding:44px clamp(24px,4vw,56px) 60px;display:flex;flex-direction:column;min-width:0;overflow:auto}
.co.cart .pg .side{background:var(--side);padding:40px clamp(24px,3vw,40px);display:flex;flex-direction:column;overflow:auto}
.co.cart .pg .side h2{font:400 24px "Cormorant Garamond",Georgia,serif;margin:0}
.co.cart .pg .body{display:grid;grid-template-columns:120px minmax(0,520px);margin-top:7vh}
.co.cart .pg .side h2{font:400 24px "Cormorant Garamond",Georgia,serif;margin:0}
.co.cart .pg .top{display:flex;justify-content:space-between;align-items:center;gap:20px}
.co.cart .pg .steps{display:flex;gap:6px;margin-top:14px}
.co.cart .pg .steps i{width:26px;height:2px;background:#D9D6CF}
.co.cart .pg .steps i.on{background:var(--ink)}
.co.cart .pg .two{display:grid;grid-template-columns:2fr 1fr 1fr;gap:20px}
.co.cart .pg .pay{margin-top:26px}
.co.cart .pg .back{background:none;border:0;padding:0;margin-top:18px;color:var(--mute);font:inherit;cursor:pointer}
.co.cart .pg .ty h1{font-size:clamp(40px,4.6vw,58px);line-height:1.08;margin:14px 0 16px}
.co.cart .pg .ty .foot{margin-top:auto;padding-top:40px;display:flex;justify-content:space-between;align-items:flex-end;gap:28px;flex-wrap:wrap}
.co.cart .pg .ty .foot p{max-width:340px;color:#5D5953;font-size:13.5px;margin:0}
.co.cart .pg .ty .acts{display:flex;gap:12px;flex-wrap:wrap}
.co.cart .pg .ty .acts .dark{display:inline-block;width:auto;padding:15px 26px;white-space:nowrap}
@media (max-width:900px){
  .co.cart .sheet.pg{overflow:auto}
  .co.cart .pg .main,.co.cart .pg .side{overflow:visible}
  .co.cart .pg .body{grid-template-columns:1fr;gap:14px;margin-top:32px}
  .co.cart .pg .two{grid-template-columns:1fr 1fr}
  .co.cart .pg .two>:first-child{grid-column:1/-1}
}
`
