// The new homepage, at its own address so it can be seen live before it replaces marvberry.com. Hidden from search.
import type { Metadata } from "next"
import HomeV6 from "../home-v6/home-v6"

export const metadata: Metadata = { title: { absolute: "Marvberry | Give your customers more ways to buy from you" }, robots: { index: false, follow: false } }

export default function NewHome() {
  return <HomeV6 />
}
