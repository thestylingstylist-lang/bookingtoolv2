"use client"

// The storyboard's frames 02–11, in page order, each at its designed height.
import { DcFrame } from "./dc"
import * as f02 from "./frames/f02"
import * as f03 from "./frames/f03"
import * as f04 from "./frames/f04"
import * as f05 from "./frames/f05"
import * as f06 from "./frames/f06"
import * as f07 from "./frames/f07"
import * as f08 from "./frames/f08"
import * as f09 from "./frames/f09"
import * as f10 from "./frames/f10"
import * as f11 from "./frames/f11"

const FRAMES = [
  ["02", f02, 980], ["03", f03, 900], ["04", f04, 1780], ["05", f05, 560], ["06", f06, 900],
  ["07", f07, 900], ["08", f08, 900], ["09", f09, 900], ["10", f10, 1100], ["11", f11, 1180],
] as const

export default function Frames() {
  return (
    <>
      {FRAMES.map(([n, m, h]) => (
        <DcFrame key={n} id={`f${n}`} n={n} css={m.css} tpl={m.tpl} Logic={m.Logic} h={h} />
      ))}
    </>
  )
}
