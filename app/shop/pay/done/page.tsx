import type { Metadata } from "next"
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/jost/400.css"

export const metadata: Metadata = { title: { absolute: "Thank you · Marvberry Shop" }, robots: { index: false } }

export default function Done() {
  return (
    <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", background: "#FBFCF9", padding: 24, textAlign: "center", fontFamily: "Jost, sans-serif", color: "#22201D" }}>
      <div>
        <p style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 40, margin: 0 }}>Thank you.</p>
        <p style={{ marginTop: 12, fontSize: 15 }}>Your Marvberry Shop plan is active. Your receipt is on its way by email.</p>
      </div>
    </main>
  )
}
