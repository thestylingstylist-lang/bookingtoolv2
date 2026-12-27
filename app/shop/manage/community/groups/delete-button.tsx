"use client"
// Deleting a group removes its posts too, so ask first.
export default function DeleteGroup({ name }: { name: string }) {
  return <button className="rounded-full bg-transparent px-4 py-2 text-[13px] text-[#A6452F]" onClick={(e) => { if (!confirm(`Delete ${name}? Its posts go with it.`)) e.preventDefault() }}>Delete</button>
}
