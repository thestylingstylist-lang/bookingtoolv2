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
    <div className="text-sm">
      <input type="hidden" name="file_path" value={path} />
      <input type="file" onChange={pick} />
      <p className="mt-1 text-neutral-500">{state || (path ? "A file is attached." : "No file yet.")}</p>
    </div>
  )
}
