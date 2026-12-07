// Marvberry home page (marvberry.com): v4, the approved hero and the storyboard frames. v3 is in ./home-v3.
import type { Metadata } from "next"
import HomeV4 from "./home-v4/home-v4"
import SiteTracker from "./site-tracker"
import Clarity from "./clarity"

export const metadata: Metadata = {
  title: { absolute: "Marvberry — House of Marvberry" },
  alternates: { canonical: "/" },
  description: "Custom systems that run your luxury real estate business, so your mind stays with the client in front of you.",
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
