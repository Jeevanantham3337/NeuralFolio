"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { inputCls } from "./ui";

/** Chip input: type a value and press Enter or comma. Submitted as repeated hidden `name` fields. */
export function TagInput({
  name,
  label,
  hint,
  initial,
  placeholder = "Type and press Enter",
  max = 40,
  error,
}: {
  name: string;
  label: string;
  hint?: string;
  initial: string[];
  placeholder?: string;
  max?: number;
  error?: string;
}) {
  const [tags, setTags] = useState(initial);
  const [draft, setDraft] = useState("");

  const commit = (raw: string) => {
    const parts = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) {
      setDraft("");
      return;
    }
    setTags((t) => {
      const next = [...t];
      for (const p of parts) {
        if (next.length < max && !next.some((x) => x.toLowerCase() === p.toLowerCase())) next.push(p);
      }
      return next;
    });
    setDraft("");
  };

  return (
    <div className="grid gap-1.5">
      <p className="text-sm text-muted">{label}</p>
      <div className="flex flex-wrap gap-2 rounded-xl border border-white/10 bg-white/5 p-2 focus-within:border-violet">
        {tags.map((t) => (
          <span key={t} className="flex items-center gap-1 rounded-full bg-white/10 py-1 pl-3 pr-1.5 text-xs">
            {t}
            <button
              type="button"
              aria-label={`Remove ${t}`}
              className="rounded-full p-0.5 text-muted hover:text-white"
              onClick={() => setTags((x) => x.filter((y) => y !== t))}
            >
              <X size={12} />
            </button>
            <input type="hidden" name={name} value={t} />
          </span>
        ))}
        <input
          className={`${inputCls} !w-auto min-w-[10rem] flex-1 !border-0 !bg-transparent !p-1.5`}
          value={draft}
          placeholder={placeholder}
          maxLength={80}
          aria-label={label}
          onChange={(e) => (e.target.value.includes(",") ? commit(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit(draft);
            } else if (e.key === "Backspace" && draft === "") {
              setTags((t) => t.slice(0, -1));
            }
          }}
          onBlur={() => commit(draft)}
        />
      </div>
      {hint && !error && <p className="text-xs text-muted/70">{hint}</p>}
      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
