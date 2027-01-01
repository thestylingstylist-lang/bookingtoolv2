// Marvberry home page (marvberry.com): v6, Marvberry Shop. v5 (the SaaS layout) is kept in ./home-v5.
import type { Metadata } from "next"
import HomeV6 from "./home-v6/home-v6"
import SiteTracker from "./site-tracker"
import Clarity from "./clarity"

export const metadata: Metadata = {
  title: { absolute: "Marvberry | Give your customers more ways to buy from you" },
  alternates: { canonical: "/" },
  description: "You\u2019ve already built a business people love. Now give them more ways to experience it: a shop, booking, coaching and community in one place.",
}

export default function Home() {
  return (
    <>
      <HomeV6 />
      <SiteTracker />
      <Clarity />
    </>
  )
}
