"use client"

// Runs the storyboard's design frames on the homepage, as designed: the same markup, the same
// timing logic, the same animations. A frame is its template (HTML with {{ value }} slots,
// <sc-if> and <sc-for>) plus a small logic class whose renderVals() fills those slots.
import { Component, createElement, Fragment, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react"
import { attributesToProps, htmlToDOM } from "html-react-parser"

type Node = { type: string; name?: string; data?: string; attribs?: Record<string, string>; children?: Node[] }
type Scope = Record<string, unknown>[]

const SLOT = /^\{\{\s*([\s\S]+?)\s*\}\}$/
const EVENTS: Record<string, string> = { onclick: "onClick", onmouseenter: "onMouseEnter", onmouseleave: "onMouseLeave", onmousemove: "onMouseMove", onmouseover: "onMouseOver", onmouseout: "onMouseOut" }
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"])

// A slot is a name, a dotted path (it.style) or a literal.
function value(expr: string, scope: Scope): unknown {
  if (expr === "true") return true
  if (expr === "false") return false
  if (expr === "null") return null
  if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr)
  if (/^(['"]).*\1$/.test(expr)) return expr.slice(1, -1)
  const [head, ...rest] = expr.split(".")
  for (const s of scope) {
    if (s && head in s) return rest.reduce<unknown>((o, k) => (o == null ? o : (o as Record<string, unknown>)[k]), s[head])
  }
  return undefined
}

// "left: 0; font-family: 'A', b" → { left: "0", fontFamily: "'A', b" }
const styleCache = new Map<string, Record<string, string>>()
function styleOf(s: string): Record<string, string> {
  const hit = styleCache.get(s)
  if (hit) return hit
  const o: Record<string, string> = {}
  let depth = 0, cur = ""
  const parts: string[] = []
  for (const ch of s) {
    if (ch === "(") depth++
    if (ch === ")") depth--
    if (ch === ";" && depth === 0) { parts.push(cur); cur = "" } else cur += ch
  }
  parts.push(cur)
  for (const p of parts) {
    const i = p.indexOf(":")
    if (i < 0) continue
    const k = p.slice(0, i).trim(), v = p.slice(i + 1).trim()
    if (!k) continue
    o[k.startsWith("--") ? k : k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v
  }
  styleCache.set(s, o)
  return o
}

function text(data: string, scope: Scope): ReactNode {
  if (!data.includes("{{")) return data
  return data.split(/(\{\{[\s\S]+?\}\})/).map((part) => {
    const m = SLOT.exec(part)
    if (!m) return part
    const v = value(m[1], scope)
    return v == null || v === false ? "" : String(v)
  }).join("")
}

function render(nodes: Node[] | undefined, scope: Scope): ReactNode[] {
  const out: ReactNode[] = []
  ;(nodes || []).forEach((n, i) => {
    if (n.type === "text") return void out.push(text(n.data || "", scope))
    if (n.type !== "tag" && n.type !== "script" && n.type !== "style") return
    const a = n.attribs || {}
    if (n.name === "sc-if") {
      const m = SLOT.exec(a.value || "")
      if (m && value(m[1], scope)) out.push(<Fragment key={i}>{render(n.children, scope)}</Fragment>)
      return
    }
    if (n.name === "sc-for") {
      const m = SLOT.exec(a.list || "")
      const list = (m ? value(m[1], scope) : []) as unknown[]
      const as = a.as || "it"
      ;(list || []).forEach((item, j) => out.push(<Fragment key={`${i}.${j}`}>{render(n.children, [{ [as]: item, index: j }, ...scope])}</Fragment>))
      return
    }
    const fixed: Record<string, string> = {}
    const live: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(a)) {
      if (k.startsWith("hint-")) continue
      const m = SLOT.exec(v)
      if (!m) { fixed[k] = v; continue }
      const val = value(m[1], scope)
      if (k === "style") live.style = typeof val === "string" ? styleOf(val) : val
      else if (k === "class") live.className = val
      else live[EVENTS[k.toLowerCase()] || k] = val
    }
    const props = { ...attributesToProps(fixed, n.name), ...live, key: i } as Record<string, unknown>
    out.push(VOID.has(n.name!) ? createElement(n.name!, props) : createElement(n.name!, props, ...render(n.children, scope)))
  })
  return out
}

const domCache = new Map<string, Node[]>()
const domOf = (tpl: string) => {
  let d = domCache.get(tpl)
  if (!d) {
    d = htmlToDOM(tpl, { lowerCaseAttributeNames: false, lowerCaseTags: false }) as unknown as Node[]
    domCache.set(tpl, d)
  }
  return d
}

// The frames' logic classes extend this, as they did in the storyboard.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class DCLogic<S = any> extends Component<{ tpl: string }, S> {
  renderVals(): Record<string, unknown> {
    return {}
  }
  render() {
    return <>{render(domOf(this.props.tpl), [this.renderVals()])}</>
  }
}

// One frame on the page: designed at 1440px wide, scaled to fit narrower screens, centred on wider ones.
export function DcFrame({ id, n, css, tpl, Logic, h }: { id?: string; n: string; css: string; tpl: string; Logic: ComponentType<{ tpl: string }>; h: number }) {
  const ref = useRef<HTMLElement>(null)
  const [s, setS] = useState(1)
  // The sketches draw when the frame comes into view: the frame starts over the first time it's seen.
  const [run, setRun] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => setS(Math.min(1, el.clientWidth / 1440))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        setRun(1)
        io.disconnect()
      }
    }, { threshold: 0.2 })
    io.observe(el)
    return () => { ro.disconnect(); io.disconnect() }
  }, [])
  return (
    <section ref={ref} id={id} className={`dcf dcf${n}`} style={{ position: "relative", overflow: "hidden", height: h * s }}>
      <div style={{ position: "absolute", top: 0, left: "50%", width: 1440, height: h, transform: `translateX(-50%) scale(${s})`, transformOrigin: "top center" }}>
        <Logic key={run} tpl={tpl} />
      </div>
      <style>{css}</style>
    </section>
  )
}
