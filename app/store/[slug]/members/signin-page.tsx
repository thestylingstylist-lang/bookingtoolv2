// The sign-in page, shared by both doors: the shop account (person icon) and the members' area.
import { MB_CSS } from "./shell"
import SignIn from "./signin"
import { CloseSignIn } from "./close"

type Props = { join?: string; slug: string; name: string; logo: string | null; photo: string | null | undefined; next: "members" | "account"; title: string; line: string; note?: string; startOn?: "in" | "up" }

export default function SignInPage({ join, slug, name, logo, photo, next, title, line, note, startOn = "in" }: Props) {
  return (
    <div className="mb si-page">
      <a className="si-photo" href={`/store/${slug}`} aria-label="Back to the store">{photo ? <img src={photo} alt="" /> : null}</a>
      <div className="si-side">
        <CloseSignIn href={`/store/${slug}`} />
        <a className="mb-mark" href={`/store/${slug}`}>{logo ? <img src={logo} alt={name} /> : name.split(/\s+/)[0]}</a>
        <div className="si-body">
          <span className="k">{next === "members" ? "Members" : "Your account"}</span>
          <h1 className="serif">{title}</h1>
          <p className="mute" style={{ margin: "0 0 22px" }}>{line}</p>
          <SignIn slug={slug} note={note} startOn={startOn} next={next} join={join} />
        </div>
        <a className="mute" style={{ fontSize: 12.5 }} href={`/store/${slug}`}>&larr; Back to the store</a>
      </div>
      <style>{MB_CSS + SI_CSS}</style>
    </div>
  )
}

export const SI_CSS = `
.si-page{grid-template-columns:minmax(0,1.1fr) minmax(360px,1fr)}
.si-photo{position:relative;min-height:100vh;background:#E7E4DE}
.si-photo img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.si-photo{display:block;cursor:pointer}
.si-side{position:relative;padding:44px clamp(28px,6vw,90px);display:flex;flex-direction:column;min-height:100vh}
.si-x{position:absolute;top:26px;right:26px;width:44px;height:44px;display:grid;place-items:center;font-size:30px;line-height:1;color:var(--mute)}
.si-x:hover{color:var(--ink)}
.si-body{margin:auto 0;max-width:420px;width:100%;padding:40px 0}
.si-body h1{font-size:clamp(44px,5vw,62px);line-height:1;margin:12px 0 10px}
.si-tabs{display:flex;gap:26px;border-bottom:1px solid var(--line)}
.si-tabs button{background:none;border:0;border-bottom:1.5px solid transparent;margin-bottom:-1px;padding:10px 0;font:400 14px Jost,system-ui,sans-serif;color:#A39E95;cursor:pointer}
.si-tabs button[aria-selected=true]{color:var(--ink);border-bottom-color:var(--ink)}
.si .si-go{width:100%;margin-top:30px;padding:16px}
.si-link{display:block;background:none;border:0;padding:0;margin:16px 0 0;color:var(--mute);font:inherit;font-size:13px;cursor:pointer}
.si-or{display:flex;align-items:center;gap:14px;margin:26px 0;color:var(--mute);font-size:12px}
.si-or:before,.si-or:after{content:"";flex:1;height:1px;background:var(--line)}
.si-google{display:flex;align-items:center;justify-content:center;gap:12px;border:1px solid #CFCBC3;padding:14px;font-size:14px}
.si-google:hover{border-color:var(--ink)}
.si-join{margin:18px 0 0;font-size:13px;color:var(--mute)}
.si-join a{color:var(--ink);border-bottom:1px solid var(--ink)}
.si-sent{margin:24px 0 0;font:400 20px/1.4 "Cormorant Garamond",Georgia,serif}
@media (max-width:860px){.si-page{grid-template-columns:1fr}.si-photo{min-height:34vh}.si-side{min-height:auto;padding:28px 22px 40px}.si-body{padding:20px 0 30px}}
`
