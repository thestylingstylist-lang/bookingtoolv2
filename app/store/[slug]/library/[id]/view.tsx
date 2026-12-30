// The download page itself, given what to show. Kept apart so it can be previewed with sample content.
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/jost/400.css"
import "@fontsource/jost/500.css"

export type LibraryProps = { base: string; storeName: string; logo: string | null; p: { id: string; title: string; image_url: string | null; description: string | null; file_path: string | null }; info: { type: string; size: string } | null; readable: boolean; note?: string; email: string }

export default function LibraryView({ base, storeName, logo, p, info, readable, note, email }: LibraryProps) {
  return (
    <div className="lb">
      <header className="lb-top">
        <a className="lb-mark" href={base}>{logo ? <img src={logo} alt={storeName} /> : storeName}</a>
        <a className="lb-back" href={`${base}/members?library=1`}>Your library</a>
      </header>
      <main className="lb-main">
        <div className="lb-cover">
          {p.image_url ? <img src={p.image_url} alt={p.title} /> : <div className="lb-blank"><span>{p.title}</span></div>}
        </div>
        <div className="lb-copy">
          <p className="lb-k">Yours to keep</p>
          <h1>{p.title}</h1>
          <p className="lb-from">From {storeName}</p>
          {p.description && <p className="lb-desc">{p.description}</p>}
          {note && <blockquote className="lb-note"><span>A note from {storeName}</span>{note}</blockquote>}
          {p.file_path ? (
            <>
              <div className="lb-file"><span className="lb-ic" aria-hidden><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5" /></svg></span><span><b>{info?.type ?? "Your file"}</b>{info?.size && <small>{info.size}</small>}</span></div>
              <div className="lb-acts">
                <a className="lb-btn" href={`${base}/download/${p.id}`}>Download</a>
                {readable && <a className="lb-line" href={`${base}/download/${p.id}?view=1`} target="_blank" rel="noreferrer">Open in your browser</a>}
              </div>
              <p className="lb-fine">This is yours for good. Sign in with {email} any time to download it again.</p>
            </>
          ) : <p className="lb-fine">{storeName} is getting this ready. You&rsquo;ll find it right here, and we&rsquo;ll email you when it is.</p>}
        </div>
      </main>
      <style>{`
        html,body{margin:0;background:#F6F4F0}
        .lb{min-height:100vh;color:#1F1E1C;font-family:Jost,system-ui,sans-serif;-webkit-font-smoothing:antialiased}
        .lb-top{display:flex;align-items:center;justify-content:space-between;padding:22px clamp(20px,5vw,72px)}
        .lb-mark{color:#1F1E1C;text-decoration:none;font-family:'Cormorant Garamond',serif;font-size:22px;letter-spacing:.04em}
        .lb-mark img{height:34px;width:auto;display:block}
        .lb-back{color:#1F1E1C;font-size:14px;text-underline-offset:4px}
        .lb-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(32px,6vw,96px);align-items:center;max-width:1280px;margin:0 auto;padding:clamp(24px,4vw,56px) clamp(20px,5vw,72px) clamp(64px,8vw,120px)}
        .lb-cover{background:#ECE7DF;border-radius:28px;padding:clamp(28px,5vw,72px);display:grid;place-items:center;animation:lbIn 1s cubic-bezier(.2,.7,.2,1) both}
        .lb-cover img{display:block;width:100%;max-width:440px;height:auto;aspect-ratio:3/4;object-fit:cover;border-radius:6px;box-shadow:0 40px 70px -34px rgba(31,30,28,.45),0 2px 4px rgba(31,30,28,.08)}
        .lb-blank{width:100%;max-width:440px;aspect-ratio:3/4;background:#1F1E1C;color:#F6F4F0;border-radius:6px;display:grid;place-items:center;padding:32px;box-sizing:border-box;text-align:center;font-family:'Cormorant Garamond',serif;font-size:32px;box-shadow:0 40px 70px -34px rgba(31,30,28,.45)}
        .lb-copy{animation:lbIn 1s .15s cubic-bezier(.2,.7,.2,1) both}
        .lb-k{margin:0;font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#8A857D}
        .lb h1{margin:14px 0 0;font-family:'Cormorant Garamond',serif;font-weight:400;font-size:clamp(40px,5vw,68px);line-height:1.02}
        .lb-from{margin:10px 0 0;font-family:'Cormorant Garamond',serif;font-style:italic;font-size:20px;color:#5C5852}
        .lb-desc{margin:22px 0 0;max-width:520px;font-size:16px;line-height:1.7;color:#5C5852;white-space:pre-line}
        .lb-note{margin:26px 0 0;padding:20px 22px;border-left:2px solid #1F1E1C;background:#fff;border-radius:0 14px 14px 0;font-family:'Cormorant Garamond',serif;font-size:20px;line-height:1.5;white-space:pre-line;max-width:520px}
        .lb-note span{display:block;margin-bottom:6px;font-family:Jost,sans-serif;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#8A857D}
        .lb-file{display:flex;align-items:center;gap:14px;margin:30px 0 0;padding:16px 0;border-top:1px solid #E3DED6;border-bottom:1px solid #E3DED6;max-width:520px}
        .lb-ic{display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:#fff}
        .lb-file b{display:block;font-weight:500;font-size:15px}.lb-file small{display:block;font-size:13px;color:#8A857D}
        .lb-acts{display:flex;flex-wrap:wrap;align-items:center;gap:22px;margin-top:26px}
        .lb-btn{display:inline-flex;border-radius:999px;background:#1F1E1C;color:#fff;padding:16px 34px;font-size:14.5px;letter-spacing:.03em;text-decoration:none}
        .lb-line{color:#1F1E1C;font-size:14.5px;text-underline-offset:4px}
        .lb-fine{margin:22px 0 0;max-width:520px;font-size:13px;line-height:1.6;color:#8A857D}
        @keyframes lbIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
        @media (max-width:820px){.lb-main{grid-template-columns:1fr}.lb-cover{padding:32px}}
        @media (prefers-reduced-motion: reduce){.lb-cover,.lb-copy{animation:none}}
      `}</style>
    </div>
  )
}
