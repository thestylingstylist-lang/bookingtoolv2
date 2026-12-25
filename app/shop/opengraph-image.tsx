import { ImageResponse } from "next/og"

// The preview card shown when a Marvberry Shop link (including an invite link) is shared.
export const alt = "Marvberry Shop · Your store, community and bookings in one place"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 80px", background: "#16151a", color: "#f4f3f1", fontFamily: "Georgia, serif" }}>
        <div style={{ fontSize: 40, letterSpacing: 2 }}>Marvberry Shop</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, lineHeight: 1.1, maxWidth: 1000 }}>Your store, your community, your bookings. One place.</div>
          <div style={{ fontSize: 30, marginTop: 28, color: "#d6d4d0" }}>$9.99 a month · New Year&rsquo;s price</div>
        </div>
      </div>
    ),
    size,
  )
}
