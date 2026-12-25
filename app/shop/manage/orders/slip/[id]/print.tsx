"use client"
export default function PrintButton() {
  return <button onClick={() => window.print()} style={{ border: 0, borderRadius: 999, background: "#22201D", color: "#fff", padding: "10px 24px", font: "inherit", cursor: "pointer" }}>Print</button>
}
