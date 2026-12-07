// Resources pages: the homepage's own tokens, fonts and textures, scoped under .mvr.
export const MVR_CSS = String.raw`
.mvr{--char:#141414;--cream:#F3EDE2;--paper:#F8F8F8;--ink:#1F1C18;--soft:#4A453E;--gold:#C2A46B;--golddeep:#8C7040;--hair:rgba(31,28,24,.1);
  --serif:"Cormorant Garamond",Georgia,serif;--mono:"Cutive Mono","Courier New",monospace;
  min-height:100vh;background:var(--paper) url(/home/marvberry-paper-texture.png) repeat;background-size:512px;color:var(--ink);font:400 20px/1.55 var(--serif);-webkit-font-smoothing:antialiased}
.mvr *{box-sizing:border-box;min-width:0}
.mvr a{color:inherit}
.mvr :focus-visible{outline:1px solid var(--golddeep);outline-offset:4px}
/* the homepage menu, same look, held at the top */
.mvr .top{position:sticky;top:0;z-index:50}
.mvr .menu{height:48px;display:flex;align-items:center;justify-content:flex-end;padding:0 max(4vw,20px);background:rgba(248,248,248,.62);-webkit-backdrop-filter:blur(14px) saturate(1.1);backdrop-filter:blur(14px) saturate(1.1);border-bottom:1px solid rgba(31,28,24,.08)}
.mvr .menu a{font:400 16px var(--mono);color:var(--ink);text-decoration:none;letter-spacing:.02em;border-bottom:1px solid var(--gold);padding:2px 0}
@media(max-width:760px){.mvr .menu a{font-size:14px}}
.mvr .bar{height:56px;display:flex;align-items:center;justify-content:center;background:var(--char) url(/home/charcoal-grain.png) repeat;background-size:512px}
.mvr .bwm{display:block;width:110px;aspect-ratio:1360/262;-webkit-mask:url(/marvberry-wordmark.png) center/contain no-repeat;mask:url(/marvberry-wordmark.png) center/contain no-repeat;background:var(--gold)}
.mvr main{max-width:1120px;margin:0 auto;padding:clamp(56px,9vh,104px) max(6vw,22px) 96px}
.mvr .lab{margin:0;font:400 12px/1 var(--mono);letter-spacing:.16em;text-transform:uppercase;color:var(--golddeep)}
.mvr h1{margin:18px 0 0;max-width:16em;font:400 clamp(38px,5vw,68px)/1.06 var(--serif);letter-spacing:-.005em;text-wrap:balance}
.mvr .sub{margin:20px 0 0;max-width:40em;font:400 clamp(17px,1.5vw,20px)/1.7 var(--mono);color:var(--soft);text-wrap:pretty}
.mvr .body{margin:22px 0 0;max-width:34em;font:400 clamp(19px,1.7vw,23px)/1.6 var(--serif);text-wrap:pretty}
.mvr .gl{width:120px;height:1px;background:var(--gold);margin:34px 0 0}
.mvr form.sign{margin-top:36px;display:grid;grid-template-columns:1fr 1.4fr auto;gap:12px;max-width:760px}
.mvr form.sign input{height:52px;border:1px solid rgba(31,28,24,.18);background:#fff;padding:0 16px;font:400 16px var(--mono);color:var(--ink);border-radius:0}
.mvr form.sign input::placeholder{color:rgba(31,28,24,.4)}
.mvr .btn{height:52px;display:inline-flex;align-items:center;justify-content:center;padding:0 30px;background:var(--char);color:var(--cream);border:0;border-radius:0;font:400 15px var(--mono);letter-spacing:.04em;cursor:pointer;text-decoration:none;transition:background .4s}
.mvr .btn:hover{background:#2a2622}
.mvr .btn:disabled{opacity:.55;cursor:default}
.mvr .fine{margin:14px 0 0;font:400 13px var(--mono);letter-spacing:.04em;color:var(--soft)}
.mvr .err{margin:12px 0 0;font:400 14px var(--mono);color:#8a2c2c}
.mvr .grid{margin-top:64px;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:40px 28px}
.mvr .card{display:flex;flex-direction:column}
.mvr .cover{aspect-ratio:4/5;background:var(--char) url(/home/charcoal-grain.png) repeat;background-size:512px;color:var(--cream);display:flex;flex-direction:column;justify-content:flex-end;padding:26px;box-shadow:0 24px 50px -30px rgba(31,28,24,.5)}
.mvr .cover img{width:100%;height:100%;object-fit:cover;display:block}
.mvr .cover.img{padding:0;background:#fff;aspect-ratio:612/792}
.mvr .cover .cn{font:400 11px var(--mono);letter-spacing:.16em;color:var(--gold)}
.mvr .cover .ct{margin-top:12px;font:400 30px/1.08 var(--serif)}
.mvr .card .cl{margin:18px 0 0;font:400 11px var(--mono);letter-spacing:.16em;text-transform:uppercase;color:var(--golddeep)}
.mvr .card h2{margin:8px 0 0;font:400 26px/1.15 var(--serif)}
.mvr .card p{margin:8px 0 0;font:400 15px/1.6 var(--mono);color:var(--soft)}
.mvr .card .btn{margin-top:18px;align-self:flex-start;height:46px;padding:0 24px;font-size:14px}
.mvr .gate{margin-top:56px;padding:34px;border:1px solid var(--hair);background:rgba(255,255,255,.55);max-width:820px}
.mvr .gate h2{margin:0;font:400 28px/1.2 var(--serif)}
.mvr .gate form.sign{margin-top:22px}
.mvr .until{margin:16px 0 0;font:400 13px var(--mono);color:var(--soft)}
.mvr footer{padding:28px max(6vw,22px) 40px;text-align:center;font:400 13px var(--mono);color:var(--soft)}
@media (max-width:760px){
  .mvr form.sign{grid-template-columns:1fr}
  .mvr .btn{width:100%}
  .mvr .card .btn{width:auto}
  .mvr .gate{padding:24px}
}
`
