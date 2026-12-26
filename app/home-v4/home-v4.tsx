"use client"

// Marvberry home page, v4: the approved hero (unchanged from v3), then the storyboard's frames 02–11.
import "@fontsource/cormorant-garamond/400.css"
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/cutive-mono/400.css"
import "@fontsource/ibm-plex-mono/300.css"
import "@fontsource/ibm-plex-mono/400.css"
import "@fontsource/cormorant-garamond/500.css"
import "@fontsource/inter/400.css"
import "@fontsource/inter/500.css"
import { useEffect } from "react"
import { HV3_CSS } from "../home-v3/styles"
import Frames from "./frames"
import Mobile, { MOBILE_CSS } from "./mobile"

export default function HomeV4() {
  useEffect(() => {
    const $ = (id: string) => document.getElementById(id) as HTMLElement
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const root = document.querySelector(".hv3") as HTMLElement
    const px = (v: string) => parseFloat(getComputedStyle(root).getPropertyValue(v))

    // the hero stays; the video rises over it; the slim bar sticks once it is covered
    const hin = $("hin"), cue = $("hcue"), menu = $("menu"), bar = $("bar")
    function fold() {
      const H = innerHeight, y = Math.min(scrollY, H)
      if (!still) {
        hin.style.transform = `translateY(${-y * 0.12}px)`
        hin.style.opacity = String(1 - (y / H) * 0.7)
      }
      cue.style.opacity = String(Math.max(0, 1 - scrollY / 120))
      const on = scrollY >= H - px("--bar") - 1
      bar.classList.toggle("show", on)
      menu.classList.toggle("show", on)
    }

    // desktop: the sketch tilts slightly toward the cursor, the labels drift a bit more.
    // Off on touch screens and for people who turn on "reduce motion".
    const heroEl = $("mv-hero"), far = $("mv-far"), near = $("mv-near")
    let mx = 0, my = 0, raf = 0
    const apply = () => {
      raf = 0
      far.style.transform = `perspective(1400px) rotateY(${mx * 3}deg) rotateX(${-my * 3}deg) translate(${mx * -10}px,${my * -8}px)`
      near.style.transform = `translate(${mx * -20}px,${my * -14}px)`
    }
    const onMove = (e: MouseEvent) => {
      const r = heroEl.getBoundingClientRect()
      mx = (e.clientX - r.left) / r.width - 0.5
      my = (e.clientY - r.top) / r.height - 0.5
      if (!raf) raf = requestAnimationFrame(apply)
    }
    const onLeave = () => {
      mx = 0
      my = 0
      if (!raf) raf = requestAnimationFrame(apply)
    }
    const tilt = !still && matchMedia("(hover: hover) and (pointer: fine)").matches
    if (tilt) {
      heroEl.addEventListener("mousemove", onMove)
      heroEl.addEventListener("mouseleave", onLeave)
    }

    addEventListener("scroll", fold, { passive: true })
    addEventListener("resize", fold)
    fold()
    return () => {
      removeEventListener("scroll", fold)
      removeEventListener("resize", fold)
      heroEl.removeEventListener("mousemove", onMove)
      heroEl.removeEventListener("mouseleave", onLeave)
    }
  }, [])

  // "Discover Marvberry": glide to section 2, landing just under the menu.
  function discover(e: React.MouseEvent<HTMLAnchorElement>) {
    e.preventDefault()
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    const root = document.querySelector(".hv3") as HTMLElement
    const px = (v: string) => parseFloat(getComputedStyle(root).getPropertyValue(v))
    const f = document.getElementById("f02")!
    scrollTo({ top: f.getBoundingClientRect().top + scrollY - (px("--bar") + px("--menu")), behavior: still ? "auto" : "smooth" })
  }

  return (
    <div className="hv3">
      <header className="top" id="top">
        {/* The approved "frosted sketch" hero. Colours, fonts, copy and spacing as designed. */}
        <section className="mv-hero" id="mv-hero">
          <svg className="mv-layer mv-grain" aria-hidden="true">
            <filter id="mvGrain"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
            <rect width="100%" height="100%" filter="url(#mvGrain)" />
          </svg>
          <svg className="mv-layer mv-sketch" id="mv-far" aria-hidden="true" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
            <line className="s k c1" pathLength={1} x1="720" y1="-10" x2="720" y2="910" />
            <line className="s f c1" pathLength={1} x1="30" y1="262" x2="1410" y2="262" />
            <line className="s f c1" pathLength={1} x1="100" y1="254" x2="100" y2="270" />
            <line className="s f c1" pathLength={1} x1="1340" y1="254" x2="1340" y2="270" />
            <line className="s f c2" pathLength={1} x1="250" y1="256" x2="250" y2="268" />
            <line className="s f c2" pathLength={1} x1="560" y1="256" x2="560" y2="268" />
            <line className="s f c2" pathLength={1} x1="880" y1="256" x2="880" y2="268" />
            <line className="s f c2" pathLength={1} x1="1180" y1="256" x2="1180" y2="268" />
            <circle className="dt g c2" cx="560" cy="262" r="3" />
            <line className="s f c2" pathLength={1} x1="250" y1="212" x2="330" y2="212" />
            <circle className="dt f c2" cx="330" cy="212" r="2.5" />
            <path className="s f dash c2" pathLength={1} d="M1150 372 h176 v132 h-176 Z" />
            <line className="s f c3" pathLength={1} x1="1150" y1="394" x2="1326" y2="394" />
            <line className="s f thin c3" pathLength={1} x1="1166" y1="412" x2="1300" y2="412" />
            <line className="s f thin c3" pathLength={1} x1="1166" y1="426" x2="1270" y2="426" />
            <line className="s f c3" pathLength={1} x1="1340" y1="384" x2="1400" y2="384" />
            <circle className="dt f c3" cx="1400" cy="384" r="2.5" />
            <path className="s f c3" pathLength={1} d="M320 640 h150 v160 h-150 Z" />
            <line className="s f thin c4" pathLength={1} x1="395" y1="640" x2="395" y2="800" />
            <line className="s f thin c4" pathLength={1} x1="320" y1="692" x2="470" y2="692" />
            <line className="s f c4" pathLength={1} x1="490" y1="720" x2="560" y2="720" />
            <circle className="dt f c4" cx="560" cy="720" r="2.5" />
            <path className="s f c4" pathLength={1} d="M70 640 L150 560 L250 560" />
            <path className="s f c4" pathLength={1} d="M250 553 h14 v14 h-14 Z" />
          </svg>
          <div className="mv-layer mv-labels" id="mv-near" aria-hidden="true">
            <svg className="mv-layer" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" style={{ width: "100%", height: "100%" }}>
              <text className="lab" x="250" y="202">Deals</text>
              <text className="lab" x="1150" y="528">Clients</text>
              <text className="lab" x="490" y="746">Showings</text>
              <text className="lab" x="272" y="564">Signatures</text>
            </svg>
            <p className="mv-corner mv-tl">Marvberry, New York.<br />40.7128° N, 74.0060° W</p>
            <p className="mv-corner mv-tr">The Marvberry Suite<br />Designed around you.</p>
            <p className="mv-corner mv-bl">Deals · Paperwork<br />Client communication</p>
            <p className="mv-corner mv-br">01 / 12</p>
          </div>
          <div className="mv-layer mv-fog" aria-hidden="true" />
          <p className="mv-house">House of Marvberry</p>
          <div className="mv-content" id="hin">
            <h1 className="mv-h1">A beautiful website is the start.<br /><em>A profitable business is the point.</em></h1>
            <p className="mv-sub">Marvberry is an e-commerce platform built by sales and business people, not tech people. Your website, booking, shop and community, with a back office that shows you what&rsquo;s actually making you money.</p>
            <a className="mv-btn" href="/shop">Start your store</a>
          </div>
          <span className="mv-cue" id="hcue">
            <svg className="mv-arrow" aria-hidden="true" width="14" height="26" viewBox="0 0 14 26" fill="none" stroke="#B39762" strokeWidth="1"><path d="M7 1v23M1 18l6 6 6-6" /></svg>
          </span>
        </section>
      </header>

      <div className="bar" id="bar">
        <div className="bwm" role="img" aria-label="Marvberry" />
      </div>

      <nav className="menu" id="menu" aria-label="Main">
        <a href="/chat">Private fitting</a>
      </nav>

      <div className="spacer" />

      <main className="frames">
        <Frames />
        <Mobile />
      </main>
      <style>{HV3_CSS}</style>
      <style>{MOBILE_CSS}</style>
      <style>{`.hv3 .frames{position:relative;z-index:2}.hv3 .dcf{scroll-margin-top:104px}`}</style>
    </div>
  )
}
