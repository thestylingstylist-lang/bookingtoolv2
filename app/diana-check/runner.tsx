"use client"

import { useState } from "react"
import { runScenario, type Checked } from "./actions"

export default function Runner({ titles }: { titles: string[] }) {
  const [done, setDone] = useState<(Checked | null)[]>(titles.map(() => null))
  const [busy, setBusy] = useState(-1)
  async function all() {
    for (let i = 0; i < titles.length; i++) {
      setBusy(i)
      const r = await runScenario(i).catch((e) => ({ title: titles[i], lines: [], error: String(e?.message ?? e) }))
      setDone((d) => d.map((x, j) => (j === i ? r : x)))
    }
    setBusy(-1)
  }
  const text = done
    .map((d, i) => (d ? `${i + 1}. ${d.title}\n${d.lines.map((l) => `${l.me ? "Agent" : "Diana"}: ${l.text}`).join("\n")}${d.error ? `\n(${d.error})` : ""}` : ""))
    .filter(Boolean)
    .join("\n\n")
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "48px 24px", font: "15px/1.6 Inter, system-ui, sans-serif", color: "#242424" }}>
      <h1 style={{ font: "400 36px 'Cormorant Garamond', Georgia, serif", margin: "0 0 8px" }}>Diana check</h1>
      <p style={{ color: "#666", margin: "0 0 24px" }}>Ten moments from a real deal. Diana reads your real records. Nothing is changed or sent.</p>
      <button onClick={all} disabled={busy >= 0} style={{ padding: "12px 22px", background: "#24221E", color: "#F8F8F8", border: 0, font: "12px 'IBM Plex Mono', monospace", letterSpacing: ".18em", textTransform: "uppercase", cursor: "pointer" }}>
        {busy >= 0 ? `Running ${busy + 1} of ${titles.length}…` : "Run all ten"}
      </button>
      {done.map((d, i) =>
        d ? (
          <section key={i} style={{ marginTop: 32, paddingTop: 20, borderTop: "1px solid #e5e0d8" }}>
            <h2 style={{ font: "400 22px 'Cormorant Garamond', Georgia, serif", margin: "0 0 12px" }}>{i + 1}. {d.title}</h2>
            {d.lines.map((l, j) => (
              <div key={j} style={{ margin: "0 0 12px" }}>
                <b style={{ color: l.me ? "#9C7F4A" : "#242424" }}>{l.me ? "Agent" : "Diana"}:</b> <span style={{ whiteSpace: "pre-wrap" }}>{l.text}</span>
                {l.did?.length ? <div style={{ marginTop: 4, color: "#999", font: "11px/1.5 'IBM Plex Mono', monospace" }}>{l.did.join(" · ")}</div> : null}
              </div>
            ))}
            {d.error && <p style={{ color: "#a33" }}>{d.error}</p>}
          </section>
        ) : null,
      )}
      {text && (
        <section style={{ marginTop: 40 }}>
          <p style={{ color: "#666" }}>All replies, to copy and send:</p>
          <textarea readOnly value={text} style={{ width: "100%", height: 320, font: "13px/1.5 Inter, system-ui, sans-serif", padding: 12 }} />
        </section>
      )}
    </main>
  )
}
