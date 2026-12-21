// A seller's store: quiet, editorial, built around their own logo and pictures.
export const STORE_CSS = String.raw`
.st{--ink:#1d1b19;--soft:#5d5852;--line:rgba(29,27,25,.12);--paper:#fbfaf8;--accent:#1d1b19;
  --serif:"Cormorant Garamond",Georgia,serif;--sans:Inter,system-ui,sans-serif;
  min-height:100vh;background:var(--paper);color:var(--ink);font:400 16px/1.6 var(--sans);-webkit-font-smoothing:antialiased}
.st *{box-sizing:border-box}
.st a{color:inherit}
.st .top{position:sticky;top:0;z-index:30;display:flex;align-items:center;justify-content:space-between;gap:16px;height:72px;padding:0 max(4vw,18px);background:rgba(251,250,248,.92);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.st .logo img{height:44px;width:auto;display:block}
.st .logo b{font:400 26px var(--serif)}
.st .nav{display:flex;align-items:center;gap:22px;font-size:14px}
.st .nav a{text-decoration:none}
.st .cartbtn{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border:1px solid var(--ink);background:none;font:500 13px var(--sans);letter-spacing:.06em;text-transform:uppercase;cursor:pointer;color:var(--ink)}
.st .cartbtn span{display:inline-grid;place-items:center;min-width:22px;height:22px;border-radius:11px;background:var(--ink);color:#fff;font-size:12px}
.st .banner{width:100%;overflow:hidden}.st .banner img{display:block;width:100%;height:min(56.25vw,82vh);min-height:420px;object-fit:cover;object-position:49% 20%}@media(max-width:1023px){.st .banner img{height:72vw;min-height:0}}@media(max-width:599px){.st .banner img{height:118vw;object-position:57% 30%}}
.st .wrap{max-width:1180px;margin:0 auto;padding:0 max(4vw,18px)}
.st .intro{max-width:720px;margin:64px auto 0;text-align:center}
.st .intro h1{margin:0;font:400 clamp(36px,5vw,56px)/1.1 var(--serif)}
.st .intro p{margin:14px 0 0;color:var(--soft);white-space:pre-line}
.st h2.sec{margin:80px 0 24px;font:400 34px/1.15 var(--serif);text-align:center}
.st .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:36px 26px}
.st .card{display:flex;flex-direction:column}
.st .card .ph{aspect-ratio:4/5;background:#efece7;overflow:hidden}
.st .card .ph img{width:100%;height:100%;object-fit:cover;display:block}
.st .card h3{margin:16px 0 0;font:400 23px/1.2 var(--serif)}
.st .card .pr{margin:6px 0 0;font-size:15px}
.st .card .ds{margin:8px 0 0;color:var(--soft);font-size:14px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.st .card .tag{margin-top:10px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--soft)}
.st .btn{display:inline-flex;align-items:center;justify-content:center;height:48px;padding:0 24px;background:var(--ink);color:#fff;border:0;font:500 13px var(--sans);letter-spacing:.1em;text-transform:uppercase;cursor:pointer;text-decoration:none}
.st .btn.line{background:none;color:var(--ink);border:1px solid var(--ink)}
.st .btn:disabled{opacity:.5;cursor:default}
.st .card .btn{margin-top:16px;align-self:stretch}
.st .member{margin:80px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:0;background:#f1ede6}
.st .member .mt{padding:48px 44px}
.st .member .mt h2{margin:0;font:400 38px/1.1 var(--serif)}
.st .member .mt p{color:var(--soft);white-space:pre-line}
.st .member .mp{padding:48px 44px;border-left:1px solid var(--line);display:flex;flex-direction:column;justify-content:center}
.st .member .amt{font:400 54px/1 var(--serif)}
.st .member .amt small{font:400 15px var(--sans);color:var(--soft)}
.st .foot{margin-top:100px;padding:36px max(4vw,18px);border-top:1px solid var(--line);display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;font-size:13px;color:var(--soft)}
.st .drawer{position:fixed;inset:0;z-index:60;display:flex;justify-content:flex-end;background:rgba(0,0,0,.28)}
.st .drawer .panel{width:min(480px,100%);height:100%;overflow:auto;background:#fff;padding:28px 26px;display:flex;flex-direction:column}
.st .drawer h2{margin:0 0 18px;font:400 30px var(--serif);display:flex;justify-content:space-between;align-items:center}
.st .drawer .x{background:none;border:0;font-size:26px;cursor:pointer;line-height:1}
.st .line-it{display:grid;grid-template-columns:64px 1fr auto;gap:14px;align-items:center;padding:14px 0;border-bottom:1px solid var(--line)}
.st .line-it img{width:64px;height:80px;object-fit:cover;background:#efece7}
.st .line-it b{display:block;font:400 19px/1.2 var(--serif)}
.st .line-it small{color:var(--soft)}
.st .line-it button{background:none;border:0;color:var(--soft);font-size:13px;text-decoration:underline;cursor:pointer}
.st .tot{display:flex;justify-content:space-between;margin:20px 0;font:400 24px var(--serif)}
.st .note{font-size:13px;color:var(--soft)}
.st .err{color:#8a2c2c;font-size:14px}
.st .page{max-width:820px;margin:0 auto;padding:64px max(4vw,18px) 40px}
.st .page h1{margin:0;font:400 clamp(34px,4.5vw,50px)/1.1 var(--serif)}
.st .page h2{margin:44px 0 14px;font:400 28px var(--serif)}
.st .page .lead{color:var(--soft)}
.st .rows{border-top:1px solid var(--line)}
.st .row{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:16px 0;border-bottom:1px solid var(--line)}
.st .row b{font:400 20px/1.25 var(--serif)}
.st .row small{display:block;color:var(--soft);font-size:13px}
.st form.signin{display:flex;gap:10px;margin-top:20px;flex-wrap:wrap}
.st form.signin input{flex:1;min-width:220px;height:48px;border:1px solid var(--line);padding:0 14px;font:400 16px var(--sans);background:#fff}
@media(max-width:800px){.st .member{grid-template-columns:1fr}.st .member .mp{border-left:0;border-top:1px solid var(--line)}.st .member .mt,.st .member .mp{padding:34px 24px}}
`
