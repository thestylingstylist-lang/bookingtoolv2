// Turns the storyboard's design frames (Frame02–Frame11 .dc.html) into homepage modules.
// Each frame gives: its CSS (scoped to the frame), its markup template, and its logic class.
// Usage: node scripts/dc-extract.mjs <dir with F02.html…F11.html> <out dir>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import postcss from "postcss"

const [, , src, out] = process.argv
mkdirSync(out, { recursive: true })

// The handover's colour for light sections.
const LIGHT_FROM = /#F3EEE6/gi
const LIGHT_TO = "#F8F8F8"
// The storyboard's pictures, saved into public/home/v4.
const BLOBS = { "55403695cf76bf6d4c2246dc13b6d1f3": "/home/v4/east-96th.jpg", "07ce6b9d4d7668729dc77f332abd4b7b": "/home/v4/curated.jpg" }

// Where the buttons and footer links go. Suite buttons: sign-up. Private fitting: the fitting chat.
const LINKS = {
  "06": { "#join": "/checkout" },
  "07": { "#suite": "/checkout" },
  "08": { "#fitting": "/chat" },
  "10": { "#suite": "/checkout", "#fitting": "/chat" },
  "11": { "#suite": "#f06", "#atelier": "#f08", "#security": "#f09", "#privacy": "/privacy", "#terms": "/terms", "#contact": "mailto:team@marvberry.com" },
}

for (const n of ["02", "03", "04", "05", "06", "07", "08", "09", "10", "11"]) {
  let html = readFileSync(`${src}/F${n}.html`, "utf8").replace(LIGHT_FROM, LIGHT_TO).replace(/\/_blob\/([0-9a-f]{32})/g, (m, id) => BLOBS[id] || m)
  for (const [from, to] of Object.entries(LINKS[n] || {})) html = html.split(`href="${from}"`).join(`href="${to}"`)
  const scope = `.dcf${n}`
  const style = (html.match(/<style>([\s\S]*?)<\/style>/) || [, ""])[1]
  const tpl = html.split("</helmet>")[1].split(/<script type="text\/x-dc"/)[0].replace(/<\/x-dc>[\s\S]*$/, "").trim()
  const logic = (html.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/) || [, ""])[1].trim()

  // Scope the CSS: every selector sits under the frame; keyframes get the frame's suffix.
  const root = postcss.parse(style)
  const kf = new Set()
  root.walkAtRules(/keyframes$/, (r) => { kf.add(r.params); r.params = `${r.params}_${n}` })
  root.walkRules((r) => {
    if (r.parent && r.parent.type === "atrule" && /keyframes$/.test(r.parent.name)) return
    r.selectors = r.selectors.map((s) => (/^(body|html)\b/.test(s) ? scope : `${scope} ${s}`))
  })
  root.walkDecls(/^animation(-name)?$/, (d) => { for (const k of kf) d.value = d.value.replace(new RegExp(`\\b${k}\\b`, "g"), `${k}_${n}`) })
  // Inline styles in the template can name keyframes too.
  let t = tpl
  for (const k of kf) t = t.replace(new RegExp(`\\b${k}\\b`, "g"), `${k}_${n}`)
  let l = logic
  for (const k of kf) l = l.replace(new RegExp(`\\b${k}\\b`, "g"), `${k}_${n}`)

  const body = l ? l.replace(/class Component extends DCLogic/, "export class Logic extends DCLogic") : "export class Logic extends DCLogic { renderVals() { return {} } }"
  writeFileSync(
    `${out}/f${n}.ts`,
    `// @ts-nocheck\n// Generated from the storyboard frame ${n} by scripts/dc-extract.mjs. Edit the copy in the storyboard or here, then keep them in step.\nimport { DCLogic } from "../dc"\nexport const css = ${JSON.stringify(root.toString())}\nexport const tpl = ${JSON.stringify(t)}\n${body}\n`,
  )
  console.log(n, "css", root.toString().length, "tpl", t.length, "logic", l.length)
}
