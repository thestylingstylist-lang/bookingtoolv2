// Marvberry home page (marvberry.com): v4, the approved hero and the storyboard frames. v3 is in ./home-v3.
import type { Metadata } from "next"
import HomeV4 from "./home-v4/home-v4"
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
      <HomeV4 />
      <SiteTracker />
      <Clarity />
    </>
  )
}
