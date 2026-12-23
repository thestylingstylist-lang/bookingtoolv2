"use client"

import { useState } from "react"
import { fileUploadUrl } from "../actions"

// Uploads a digital product's file straight to private storage, then fills in its path for saving.
export default function FileField({ storeId, current }: { storeId: string; current: string | null }) {
  const [path, setPath] = useState(current ?? "")
  const [state, setState] = useState("")
  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    setState("Uploading…")
    const u = await fileUploadUrl(storeId, f.name)
    if (!u) return setState("Upload couldn't start.")
    const r = await fetch(u.url, { method: "PUT", body: f, headers: { "Content-Type": f.type || "application/octet-stream" } })
    if (!r.ok) return setState("Upload failed.")
    setPath(u.path)
    setState(`Uploaded ${f.name}. Save to keep it.`)
  }
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <input type="hidden" name="file_path" value={path} />
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-[13px] text-neutral-900 transition-colors hover:border-neutral-900">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 16V4M7 9l5-5 5 5M5 20h14" /></svg>
        {path ? "Replace file" : "Choose a file"}
        <input type="file" onChange={pick} className="sr-only" />
      </label>
      {(state || path) && <span className="text-[12.5px] text-neutral-500">{state || "A file is attached."}</span>}
    </div>
  )
}
