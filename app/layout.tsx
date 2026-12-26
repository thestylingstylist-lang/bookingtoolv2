import type { Metadata } from "next"
import "./globals.css"
import "@fontsource/instrument-serif/400.css"
import "@fontsource/instrument-serif/400-italic.css"
import { GeistSans } from "geist/font/sans"
import MessagesDock from "./messages-dock"

const TITLE = "Marvberry | Your website, booking, shop and community in one place"
const DESCRIPTION =
  "Marvberry is an e-commerce platform for small business owners who want their website, booking, shop and community in one beautiful place."

export const metadata: Metadata = {
  metadataBase: new URL("https://marvberry.com"),
  title: {
    default: TITLE,
    template: "%s · Marvberry",
  },
  description: DESCRIPTION,
  applicationName: "Marvberry",
  keywords: [
    "website for small business",
    "online booking for small business",
    "online shop builder",
    "membership community platform",
    "website builder with booking",
    "e-commerce platform for small business",
  ],
  openGraph: {
    type: "website",
    siteName: "Marvberry",
    url: "https://marvberry.com",
    title: TITLE,
    description: DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  alternates: { canonical: "/" },
  appleWebApp: { capable: true, title: "Marvberry", statusBarStyle: "default" },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={GeistSans.variable}>
      <body className="font-sans antialiased">
        {children}
        <MessagesDock />
      </body>
    </html>
  )
}
