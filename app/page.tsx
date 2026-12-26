// Marvberry home page (marvberry.com): v5, the SaaS layout. v4 (the storyboard) is in ./home-v4.
import type { Metadata } from "next"
import HomeV5 from "./home-v5/home-v5"
import SiteTracker from "./site-tracker"
import Clarity from "./clarity"

export const metadata: Metadata = {
  title: { absolute: "Marvberry | Your website, booking, shop and community in one place" },
  alternates: { canonical: "/" },
  description: "Marvberry is an e-commerce platform for small business owners who want their website, booking, shop and community in one beautiful place.",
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
