"use client"
// Shows a PDF page by page, exactly as printed: the broker's logo, layout and footer.
import { useEffect, useState } from "react"

type PdfJs = typeof import("pdfjs-dist")

export default function PdfPages({ src, data, label = "Document" }: { src?: string; data?: string; label?: string }) {
  const [pages, setPages] = useState<string[]>([])
  const [state, setState] = useState<"loading" | "ready" | "error">("loading")
  useEffect(() => {
    let off = false
    setState("loading")
    ;(async () => {
      try {
        const pdfjs: PdfJs = await import("pdfjs-dist")
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString()
        const input = data ? { data: Uint8Array.from(atob(data), (c) => c.charCodeAt(0)) } : { url: src! }
        const d = await pdfjs.getDocument(input).promise
        const out: string[] = []
        for (let i = 1; i <= Math.min(d.numPages, 30); i++) {
          const p = await d.getPage(i)
          const base = p.getViewport({ scale: 1 })
          const vp = p.getViewport({ scale: (900 / base.width) * 1.6 })
          const c = document.createElement("canvas")
          c.width = vp.width
          c.height = vp.height
          await p.render({ canvas: c, canvasContext: c.getContext("2d")!, viewport: vp }).promise
          out.push(c.toDataURL("image/jpeg", 0.88))
        }
        if (!off) {
          setPages(out)
          setState("ready")
        }
      } catch {
        if (!off) setState("error")
      }
    })()
    return () => {
      off = true
    }
  }, [src, data])

  if (state === "loading") return <p className="py-10 text-center text-[14px] text-lxsoft">Opening the document…</p>
  if (state === "error")
    return (
      <p className="py-10 text-center text-[14px] text-lxsoft">
        This document couldn&rsquo;t open here.{" "}
        {src && (
          <a href={src} target="_blank" rel="noreferrer" className="border-b border-lxgold text-lxink">
            Open it in a new tab
          </a>
        )}
      </p>
    )
  return (
    <div className="space-y-4">
      {pages.map((u, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={u} alt={`${label}, page ${i + 1} of ${pages.length}`} className="block w-full border border-black/[0.08] bg-white shadow-sm" />
      ))}
    </div>
  )
}
