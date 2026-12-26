import { ImageResponse } from "next/og"

// The preview card shown when marvberry.com is shared in a text, DM or email.
export const alt = "Marvberry · Your website, booking, shop and community in one place"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#16151a",
          color: "#f4f3f1",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ fontSize: 40, letterSpacing: 2 }}>Marvberry</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, lineHeight: 1.1, maxWidth: 950 }}>
            Your website, booking, shop and community in one place.
          </div>
          <div style={{ fontSize: 30, marginTop: 28, color: "#d6d4d0" }}>
            Made for small business owners
          </div>
        </div>
      </div>
    ),
    size
  )
}
