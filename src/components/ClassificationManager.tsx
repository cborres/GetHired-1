"use client"

import React, { useEffect, useState } from "react"
import type {
  ClassificationKind,
  ClassificationRenameResult,
  Classifications,
  ClassificationUsage,
} from "@gethired/contracts"
import { apiClient, ApiClientError } from "@/lib/api-client"

export interface ClassificationManagerProps {
  classifications: Classifications | null
  loading: boolean
  error: string
  onClose: () => void
  /** Called after a rename so the dashboard reloads companies and classifications. */
  onChanged: () => void
}

const KIND_LABEL: Record<ClassificationKind, string> = {
  industry: "Industries",
  specialization: "Specializations",
}

/** FR-C05: rename or merge industries and specializations across every company that uses them. */
export default function ClassificationManager({
  classifications,
  loading,
  error,
  onClose,
  onChanged,
}: ClassificationManagerProps) {
  const [kind, setKind] = useState<ClassificationKind>("industry")
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState("")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [failure, setFailure] = useState("")
  const [filter, setFilter] = useState("")

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [busy, onClose])

  const items: ClassificationUsage[] =
    (kind === "industry" ? classifications?.industries : classifications?.specializations) ?? []
  const shown = items.filter((item) => item.name.toLowerCase().includes(filter.trim().toLowerCase()))
  const existing = draft.trim() && items.find((item) => item.name === draft.trim() && item.name !== editing)

  const startEdit = (name: string) => {
    setEditing(name)
    setDraft(name)
    setFailure("")
    setMessage("")
  }

  const save = async () => {
    if (!editing || busy) return
    const to = draft.trim()
    if (!to || to === editing) {
      setEditing(null)
      return
    }
    setBusy(true)
    setFailure("")
    try {
      const result = await apiClient.mutate<ClassificationRenameResult>(
        "/api/admin/classifications/rename",
        "POST",
        { kind, from: editing, to },
      )
      setMessage(
        `${existing ? "Merged" : "Renamed"} “${result.from}” → “${result.to}” on ${result.updated} ${result.updated === 1 ? "company" : "companies"}.`,
      )
      setEditing(null)
      onChanged()
    } catch (caught) {
      setFailure(caught instanceof ApiClientError ? caught.message : "The change could not be saved.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)" }}
      onClick={() => !busy && onClose()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="classification-title"
    >
      <div
        className="bg-white rounded-[28px] w-full max-w-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-100"
        style={{ maxHeight: "90vh" }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
          <div>
            <h2 id="classification-title" className="text-[20px] font-bold text-slate-800">
              Manage classifications
            </h2>
            <p className="text-[12.5px] text-slate-500 mt-0.5">
              Renaming updates every company that uses the value, including inactive ones. Renaming to an
              existing value merges the two.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close classifications"
            className="w-9 h-9 shrink-0 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="px-6 pt-4 flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Classification type" className="flex gap-1 bg-slate-100 rounded-full p-1">
            {(Object.keys(KIND_LABEL) as ClassificationKind[]).map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={kind === value}
                onClick={() => {
                  setKind(value)
                  setEditing(null)
                  setFailure("")
                }}
                className={`px-4 py-1.5 rounded-full text-[12.5px] font-semibold cursor-pointer ${
                  kind === value ? "bg-white text-[#0066FF] shadow-2xs" : "text-slate-500"
                }`}
              >
                {KIND_LABEL[value]}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter…"
            aria-label={`Filter ${KIND_LABEL[kind].toLowerCase()}`}
            className="flex-1 min-w-[140px] bg-white border border-slate-200 rounded-full px-4 py-1.5 text-[13px] outline-none focus:border-[#0066FF]"
          />
        </div>

        {message && (
          <p role="status" className="mx-6 mt-3 text-[12.5px] text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2">
            {message}
          </p>
        )}
        {(failure || error) && (
          <p role="alert" className="mx-6 mt-3 text-[12.5px] text-red-600 bg-red-50 rounded-xl px-3 py-2">
            {failure || error}
          </p>
        )}

        <ul className="flex-1 overflow-y-auto px-6 py-4 space-y-1.5">
          {loading && !classifications && <li className="text-[13px] text-slate-400">Loading…</li>}
          {!loading && classifications && shown.length === 0 && (
            <li className="text-[13px] text-slate-400">No {KIND_LABEL[kind].toLowerCase()} match.</li>
          )}
          {shown.map((item) => (
            <li
              key={item.name}
              className="flex items-center gap-2 border border-slate-200/80 rounded-2xl px-3 py-2"
            >
              {editing === item.name ? (
                <form
                  className="flex flex-1 flex-wrap items-center gap-2"
                  onSubmit={(event) => {
                    event.preventDefault()
                    void save()
                  }}
                >
                  <input
                    autoFocus
                    value={draft}
                    maxLength={120}
                    onChange={(event) => setDraft(event.target.value)}
                    aria-label={`New name for ${item.name}`}
                    className="flex-1 min-w-[160px] border border-slate-300 rounded-full px-3 py-1.5 text-[13px] outline-none focus:border-[#0066FF]"
                  />
                  <button
                    type="submit"
                    disabled={busy || !draft.trim()}
                    className="px-3.5 py-1.5 rounded-full bg-[#0066FF] text-white text-[12px] font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {busy ? "Saving…" : existing ? "Merge" : "Rename"}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setEditing(null)}
                    className="px-3 py-1.5 rounded-full text-[12px] text-slate-500 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  {existing && (
                    <span className="w-full text-[11.5px] text-amber-700">
                      “{draft.trim()}” already exists — saving merges both into one.
                    </span>
                  )}
                </form>
              ) : (
                <>
                  <span className="flex-1 text-[13px] text-slate-700 break-words">{item.name}</span>
                  <span className="text-[11px] text-slate-500 bg-slate-100 rounded-full px-2 py-0.5">
                    {item.count} {item.count === 1 ? "company" : "companies"}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(item.name)}
                    className="px-3 py-1.5 rounded-full text-[12px] font-semibold text-[#0066FF] hover:bg-[#dfe9ff] cursor-pointer"
                  >
                    Rename
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
