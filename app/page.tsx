// Marvberry home page (marvberry.com): v5, the SaaS layout. v4 (the storyboard) is in ./home-v4.
import type { Metadata } from "next"
import HomeV5 from "./home-v5/home-v5"
import SiteTracker from "./site-tracker"
import Clarity from "./clarity"

export const metadata: Metadata = {
  title: { absolute: "Marvberry | Build a business, not just a website" },
  alternates: { canonical: "/" },
  description: "Your website, booking, shop and community in one place, plus a back office that shows you who your best clients are and what to do next. Built by sales and business people.",
}

export default function Home() {
  return (
    <>
      <HomeV5 />
      <SiteTracker />
      <Clarity />
    </>
  )
}
