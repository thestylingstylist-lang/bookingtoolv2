// A seller's store: soft, romantic, editorial — the journal look.
export const STORE_CSS = String.raw`
.st{--ink:#3B332B;--soft:#6B5E51;--rose:#8E6A58;--tan:#E6C9A6;--cream:#F7F0E4;--line:rgba(59,51,43,.16);--paper:#F2ECE1;--linen:#E9E0D2;--sage:#545A42;--peach:#E9B48C;
  --serif:"IM Fell English",Georgia,serif;--body:"Cormorant Garamond",Georgia,serif;--script:"Pinyon Script",cursive;--sans:Jost,system-ui,sans-serif;
  min-height:100vh;background:var(--paper) url(/textures/paper.jpg);background-size:600px;background-blend-mode:multiply;color:var(--ink);font:400 20px/1.6 var(--body);-webkit-font-smoothing:antialiased;overflow-x:clip}
.st *{box-sizing:border-box}
.st a{color:inherit}
.st .cap{font:400 11px var(--sans);letter-spacing:.34em;text-transform:uppercase}
.st .grain{position:absolute;inset:0;background:url(/textures/paper.jpg);background-size:420px;mix-blend-mode:multiply;opacity:.55;pointer-events:none}

/* top bar: sits on the hero, turns to paper once you scroll */
.st .top{position:fixed;top:0;left:0;right:0;z-index:30;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:16px;height:80px;padding:0 max(3vw,16px);color:var(--cream);transition:background .4s,color .4s,box-shadow .4s}
.st .top.solid{background:rgba(242,236,225,.94);backdrop-filter:blur(10px);color:var(--ink);box-shadow:0 1px 0 var(--line)}
.st .top nav{position:relative;display:flex;gap:10px;align-items:center}
.st .top nav.r{justify-content:flex-end;align-items:center}
.st .top .mlink{font:400 11px var(--sans);letter-spacing:.22em;text-transform:uppercase;color:inherit;text-decoration:none;margin-right:10px;padding:14px 4px}
@media(max-width:520px){.st .top .mlink{display:none}}
.st .top .ic{display:inline-grid;place-items:center;width:44px;height:44px;background:none;border:0;color:inherit;cursor:pointer;text-decoration:none;position:relative}
.st .top .bag i{position:absolute;top:6px;right:4px;min-width:16px;height:16px;border-radius:8px;background:var(--peach);color:#2A211A;font:500 10px/16px var(--sans);font-style:normal}
.st .top .menu{position:absolute;top:54px;left:0;min-width:220px;padding:14px 0;background:var(--paper);box-shadow:0 20px 50px rgba(40,33,26,.18);display:flex;flex-direction:column}
.st .top .menu a{padding:12px 22px;color:var(--ink);text-decoration:none;font:400 11px var(--sans);letter-spacing:.3em;text-transform:uppercase}
.st .top .menu a:hover{background:var(--linen)}
.st .logo{text-decoration:none;text-align:center;display:flex;flex-direction:column;align-items:center;line-height:1}
.st .logo span{font:400 26px var(--serif);letter-spacing:.14em;text-transform:uppercase}
.st .logo small{margin-top:5px;font:400 8px var(--sans);letter-spacing:.9em;text-transform:uppercase;padding-left:.9em}
.st .logo img{height:44px;width:auto;display:block}

/* hero: cinematic, layered, moves with the pointer */
.st .hero{--mx:0;--my:0;position:relative;height:min(62vw,100vh);min-height:620px;overflow:hidden;color:var(--cream)}
.st .hero .layer{position:absolute;inset:-3%;transition:transform 1.2s cubic-bezier(.2,.7,.2,1)}
.st .hero .layer img{width:100%;height:100%;object-fit:cover;object-position:50% 30%}
.st .hero .back{transform:translate(calc(var(--mx)*-10px),calc(var(--my)*-6px))}
.st .hero .back img{animation:kb 22s ease-out both}
.st .hero .front{transform:translate(calc(var(--mx)*-22px),calc(var(--my)*-10px));pointer-events:none}
.st .hero .front img{animation:kb 22s ease-out both}
.st .hero .doodles{transform:translate(calc(var(--mx)*22px),calc(var(--my)*16px))}
.st .hero .tint{display:none}
.st .hero .vig{display:none}.st .hero>.grain{display:none}
.st .hero .fade{display:none}

.st .hero .copy{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:0 20px;transform:translate(calc(var(--mx)*-8px),calc(var(--my)*-5px));transition:transform 1.2s cubic-bezier(.2,.7,.2,1)}
.st .hero h1{margin:0;font-weight:400;display:flex;flex-direction:column;align-items:center}
.st .hero h1 .sc{display:block;font:400 clamp(64px,11vw,170px)/1 var(--script);color:var(--peach);text-shadow:0 2px 30px rgba(20,15,10,.35);animation:ink 2.8s .5s cubic-bezier(.6,0,.3,1) both;padding:0 .2em}
.st .hero h1.split{display:grid;grid-template-columns:1fr 9vw 1fr;align-items:start;width:100%;max-width:1400px;margin-top:-4vh}
.st .hero h1.split .a{justify-self:end;text-align:right}
.st .hero h1.split .b{justify-self:start;display:flex;flex-direction:column;align-items:flex-end;text-align:left}
.st .hero h1.split .b .sf{margin-right:1.4em}
.st .hero .tag{display:block;align-self:flex-end;margin:14px 1.4em 0 0;max-width:24em;font:400 clamp(13px,1.15vw,17px)/1.55 "Courier Prime",monospace;color:var(--cream);text-align:left;text-shadow:0 1px 12px rgba(20,15,10,.5)}
.st .hero h1 .sf{display:block;margin-top:-.15em;font:400 clamp(22px,2.6vw,38px) var(--serif);letter-spacing:.04em;text-transform:uppercase;color:var(--cream);animation:rise 1.4s 1.6s both}
.st .hero .acts{display:none}
.st .doodle{position:absolute;fill:none;stroke:var(--cream);stroke-width:1.1;stroke-linecap:round;stroke-linejoin:round;opacity:.85;animation:drift 6s ease-in-out infinite alternate}
.st .doodle *{stroke-dasharray:600;animation:draw 4s ease-in-out both}
.st .d1{left:6%;top:24%}.st .d2{right:7%;top:20%;animation-delay:-2s}.st .d3{right:20%;bottom:22%;animation-delay:-4s}

.st .btn{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:0 32px;background:var(--ink);color:var(--cream);border:0;font:400 11px var(--sans);letter-spacing:.34em;text-transform:uppercase;cursor:pointer;text-decoration:none}
.st .btn.light{background:var(--cream);color:var(--ink)}
.st .btn.line{background:none;color:var(--ink);border:1px solid var(--ink)}
.st .btn.ghost{background:none;color:var(--cream);border:1px solid var(--cream)}
.st .btn:disabled{opacity:.5;cursor:default}

/* welcome */
.st .welcome{max-width:780px;margin:0 auto;padding:150px max(4vw,24px) 140px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:24px}
.st .welcome h2{margin:0;font:400 clamp(34px,4vw,52px)/1.12 var(--serif)}
.st .welcome p.body{margin:0;font-size:23px;line-height:1.6;color:#4E443B;white-space:pre-line}
.st .monogram{width:64px;height:72px}

/* journals */
.st .shelf{position:relative;background:var(--linen);padding:120px 0 130px}
.st .shelf .grain{opacity:.35}
.st .wrap{position:relative;max-width:1320px;margin:0 auto;padding:0 max(4vw,20px)}
.st .head{text-align:center;margin-bottom:70px;display:flex;flex-direction:column;align-items:center;gap:4px}
.st .head h2{margin:0;font:400 clamp(34px,4vw,54px) var(--serif);letter-spacing:.04em;text-transform:uppercase}
.st .head .s{margin:0;font:400 clamp(28px,3vw,36px) var(--script);color:var(--rose)}
.st .grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:34px 30px;align-items:stretch}
.st .card{display:flex;flex-direction:column;gap:8px;text-align:center}
.st .card .ph{aspect-ratio:3/4;overflow:hidden;background:#DED8CB}
.st .card:nth-child(4n+2) .ph{background:#EBD9D0}.st .card:nth-child(4n+3) .ph{background:#E4D8C2}.st .card:nth-child(4n+4) .ph{background:#DCDDD8}
.st .card .ph img{width:100%;height:100%;object-fit:cover;display:block;transition:transform 1.2s ease}
.st .card:hover .ph img{transform:scale(1.04)}
.st .card .no{margin:14px 0 0;font-size:10px;color:var(--soft)}
.st .card h3{margin:0;min-height:52px;font:400 21px/1.25 var(--serif)}
.st .card .pr{margin:0;font-style:italic;font-size:19px}
.st .card .ds{margin:0;color:var(--soft);font-size:17px;line-height:1.45;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.st .card .btn{margin-top:auto;min-height:46px;padding:0 12px}
.st .card .tag{margin:6px 0 0;font-size:9px;color:var(--soft)}

/* membership: lace card over a soft photo */
.st .circle{position:relative;min-height:820px;overflow:hidden;color:var(--cream);display:flex;align-items:center;justify-content:center;padding:80px 20px}
.st .circle>img,.st .circle .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:var(--sage);filter:saturate(.8) sepia(.1)}
.st .circle .tint{position:absolute;inset:0;background:rgba(40,36,26,.36)}
.st .lace{position:relative;width:min(640px,100%);min-height:600px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px;padding:70px clamp(28px,7vw,80px)}
.st .lace>svg{position:absolute;inset:0;width:100%;height:100%}
.st .lace>*:not(svg){position:relative}
.st .lace .sc{margin:0;font:400 clamp(42px,5vw,56px)/1.1 var(--script)}
.st .lace h2{margin:0;font:400 clamp(30px,3vw,40px)/1.15 var(--serif)}
.st .lace p.d{margin:0;font-size:20px;line-height:1.55;white-space:pre-line}
.st .lace .amt{margin:8px 0 0;font:400 30px var(--serif)}

/* quote */
.st .quote{padding:140px max(4vw,24px);text-align:center;display:flex;flex-direction:column;align-items:center;gap:24px}
.st .quote p{margin:0;max-width:900px;font:italic 400 clamp(26px,3vw,42px)/1.35 var(--serif)}
.st .quote .by{font:400 40px var(--script);color:var(--rose);font-style:normal}

/* printed (Amazon) */
.st .printed{padding:110px 0 120px}

.st .foot{border-top:1px solid var(--line)}
.st .foot .wrap{padding-top:56px;padding-bottom:64px;display:flex;justify-content:space-between;align-items:flex-end;gap:30px;flex-wrap:wrap}
.st .foot .sc{margin:0;font:400 38px var(--script);color:var(--rose)}
.st .foot .mark{font:400 18px var(--serif);letter-spacing:.32em;text-transform:uppercase}
.st .foot small{display:block;font:400 12px var(--sans);color:var(--soft);margin-top:8px}

/* cart drawer */
.st .drawer{position:fixed;inset:0;z-index:60;display:flex;justify-content:flex-end;background:rgba(40,33,26,.32)}
.st .drawer .panel{width:min(480px,100%);height:100%;overflow:auto;background:var(--paper) url(/textures/paper.jpg);background-size:600px;background-blend-mode:multiply;padding:28px 26px;display:flex;flex-direction:column}
/* The cart, community and members' area: her chosen app colour, flat, no paper. */
.st .drawer .panel{background:#FBFCF9}
.st.app{--paper:#FBFCF9;background:#FBFCF9}
.st .drawer h2{margin:0 0 18px;font:400 32px var(--script);color:var(--rose);display:flex;justify-content:space-between;align-items:center}
.st .drawer .x{background:none;border:0;font-size:28px;cursor:pointer;line-height:1;color:var(--ink);width:44px;height:44px}
.st .line-it{display:grid;grid-template-columns:64px 1fr auto;gap:14px;align-items:center;padding:14px 0;border-bottom:1px solid var(--line)}
.st .line-it img,.st .line-it span.ph{width:64px;height:84px;object-fit:cover;background:#DED8CB;display:block}
.st .line-it b{display:block;font:400 19px/1.25 var(--serif)}
.st .line-it small{color:var(--soft);font-size:15px}
.st .line-it button{background:none;border:0;color:var(--soft);font:400 13px var(--sans);text-decoration:underline;cursor:pointer;min-height:44px}
.st .tot{display:flex;justify-content:space-between;margin:20px 0;font:400 24px var(--serif)}
.st .gift{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-top:8px;padding:16px 0;font:400 19px var(--serif)}
.st .gift small{display:block;font:400 13px var(--sans);color:var(--soft);margin-top:2px}
.st .gift-in{display:flex;align-items:baseline;gap:4px;border-bottom:1px solid var(--ink);padding:4px 0}
.st .gift-in input{width:72px;border:0;background:none;font:400 22px var(--serif);text-align:right;outline:none}
.st .note{font-size:16px;color:var(--soft)}
.st .err{color:#8a2c2c;font-size:16px}

/* members' pages */
.st .page{max-width:820px;margin:0 auto;padding:150px max(4vw,20px) 60px}
.st .page h1{margin:0;font:400 clamp(44px,5vw,64px)/1.1 var(--script);color:var(--rose)}
.st .page h2{margin:48px 0 14px;font:400 26px var(--serif);letter-spacing:.04em;text-transform:uppercase}
.st .page .lead{color:var(--soft)}
.st .rows{border-top:1px solid var(--line)}
.st .row{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:16px 0;border-bottom:1px solid var(--line)}
.st .row b{font:400 20px/1.25 var(--serif)}
.st .row small{display:block;color:var(--soft);font-size:15px}
.st form.signin{display:flex;gap:10px;margin-top:20px;flex-wrap:wrap}
.st form.signin input{flex:1;min-width:220px;height:50px;border:1px solid var(--ink);padding:0 14px;font:400 16px var(--sans);background:#FBF7F0}

/* campaign scale: one huge line she walks through, a tiny spaced line beneath, warm light behind her */
@media(min-width:700px){
.st .hero h1.split{display:block;margin:0;width:auto;max-width:none;white-space:nowrap}
.st .hero h1.split .gap{display:none}
.st .hero h1 .sc{font-size:clamp(96px,10.5vw,210px);line-height:.9;color:var(--peach);text-shadow:none;opacity:.95;padding:0}
.st .hero h1.split .a{position:absolute;right:56%;top:31%}
.st .hero h1.split .b{position:absolute;left:56.5%;top:32%;display:flex;flex-direction:column;align-items:flex-start}
.st .hero h1 .sf{position:static;margin:.1em 0 0 1.3em!important;text-align:left;font:400 clamp(26px,2.8vw,46px) var(--serif);letter-spacing:.08em;padding:0;text-transform:uppercase;color:var(--peach)}
.st .hero .tag{position:absolute;left:59%;top:60%;margin:0!important;width:26em;white-space:normal;text-align:left;line-height:1.9;font:400 12px "Courier Prime",monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--cream);text-shadow:0 1px 10px rgba(20,15,10,.6)}
.st .hero .copy{display:block}
}



.st .tags{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0 0}
.st .tag{display:inline-block;padding:4px 12px;border:1px solid var(--line);border-radius:999px;font:400 11px var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--soft)}
.st .tag.role{background:var(--ink);color:var(--cream);border-color:var(--ink)}
/* motion */
@keyframes kb{from{transform:scale(1.08)}to{transform:scale(1)}}
@keyframes ink{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
@keyframes draw{from{stroke-dashoffset:600}to{stroke-dashoffset:0}}
@keyframes drift{from{transform:translateY(0)}to{transform:translateY(-10px)}}
@keyframes rise{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
.st .rise{animation:rise 1.2s cubic-bezier(.2,.7,.2,1) both}
.st .write{animation:ink 2.6s .3s cubic-bezier(.6,0,.3,1) both}
@supports (animation-timeline: view()){.st .rise,.st .write{animation-timeline:view();animation-range:entry 0% cover 30%}}
@media (prefers-reduced-motion: reduce){.st *{animation:none!important;transition:none!important}.st .hero .back img{filter:none}}

@media(max-width:1023px){.st .grid{grid-template-columns:repeat(2,minmax(0,1fr))}.st .d3{display:none}.st .hero{height:86vw;min-height:600px}}
@media(max-width:699px){
  .st .top{height:64px}.st .logo span{font-size:19px}.st .logo small{font-size:7px;letter-spacing:.7em}
  .st .hero{height:auto;min-height:0;padding-top:128vw}.st .hero .layer{inset:auto;top:0;left:-4%;right:-4%;height:128vw}.st .hero .layer img{object-position:47% 30%}.st .hero .copy{position:relative;inset:auto;transform:none;display:block;padding:8px 24px 0;text-align:left}.st .hero h1.split{grid-template-columns:auto;justify-items:start;margin-top:0;width:auto}.st .hero h1.split .gap{display:none}.st .hero h1.split .a,.st .hero h1.split .b{justify-self:start;text-align:left;align-items:flex-start}.st .hero h1.split .b{padding-left:.7em}.st .hero h1 .sc{font-size:60px;color:var(--rose);text-shadow:none}.st .hero h1 .sf{color:var(--ink)}.st .hero .tag{color:var(--soft);text-shadow:none;margin:14px 0 0;font-size:14px}.st .hero h1.split .b .sf{margin:4px 0 0 .3em}.st .hero .acts{display:flex;position:relative;inset:auto;padding:28px 24px 0}.st .hero .acts .btn{flex:1 1 100%;background:var(--ink);color:var(--cream)}
  .st .welcome{padding:96px 26px 88px}.st .shelf{padding:84px 0 92px}.st .head{margin-bottom:44px}.st .grid{gap:36px 14px}.st .card h3{font-size:17px;min-height:44px}
  .st .circle{min-height:680px;padding:50px 16px}.st .lace{min-height:560px;padding:60px 28px}.st .quote{padding:88px 26px}
}
/* Phones: the same opening as on a computer, words in the same places on her photo, just smaller. */
@media(max-width:699px){
  .st .hero{height:118vw;min-height:0;padding-top:0}
  .st .hero .layer{inset:-3%;height:auto}
  .st .hero .layer img{object-position:50% 30%}
  .st .hero .copy{position:absolute;inset:0;display:block;padding:0;transform:none;text-align:left}
  .st .hero h1.split{display:block;margin:0;width:auto;max-width:none;white-space:nowrap}
  .st .hero h1.split .gap{display:none}
  .st .hero h1 .sc{font-size:14vw;line-height:.9;color:var(--peach);text-shadow:none;opacity:.95;padding:0}
  .st .hero h1.split .a{position:absolute;right:58%;top:36%;text-align:right}
  .st .hero h1.split .b{position:absolute;left:56.5%;top:37%;display:flex;flex-direction:column;align-items:flex-start;text-align:left;padding-left:0}
  .st .hero h1 .sf,.st .hero h1.split .b .sf{margin:.1em 0 0 1.3em!important;font:400 4.4vw var(--serif);letter-spacing:.08em;text-transform:uppercase;color:var(--peach);text-shadow:none}
  .st .hero .tag{position:absolute;left:59%;top:58%;margin:0!important;width:36vw;white-space:normal;text-align:left;line-height:1.7;font:400 2.3vw "Courier Prime",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--cream);text-shadow:0 1px 10px rgba(20,15,10,.6)}
  .st .hero .acts{display:none}
}
`
