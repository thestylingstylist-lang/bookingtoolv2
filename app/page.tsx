// Marvberry home page (marvberry.com): v6, show what's possible first, then the words. v5 is in ./home-v5.
import type { Metadata } from "next"
import HomeV6 from "./home-v6/home-v6"
import SiteTracker from "./site-tracker"
import Clarity from "./clarity"

export const metadata: Metadata = {
  title: { absolute: "Marvberry | Give your customers more ways to buy from you" },
  alternates: { canonical: "/" },
  description: "From booking your services to shopping your products and joining your programs, create more ways for customers to experience your brand and more ways for your business to earn.",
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
