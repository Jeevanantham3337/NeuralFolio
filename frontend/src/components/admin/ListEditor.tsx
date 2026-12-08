"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { btnGhost, btnIcon, inputCls } from "./ui";

/** Ordered list of text rows (responsibilities, achievements...). Submitted as repeated `name` fields. */
export function ListEditor({
  name,
  label,
  hint,
  initial,
  placeholder,
  multiline = false,
  max = 30,
  error,
}: {
  name: string;
  label: string;
  hint?: string;
  initial: string[];
  placeholder?: string;
  multiline?: boolean;
  max?: number;
  error?: string;
}) {
  const counter = useRef(initial.length);
  const [rows, setRows] = useState(() => initial.map((value, key) => ({ key, value })));

  const update = (key: number, value: string) =>
    setRows((r) => r.map((x) => (x.key === key ? { ...x, value } : x)));
  const remove = (key: number) => setRows((r) => r.filter((x) => x.key !== key));
  const move = (i: number, d: -1 | 1) =>
    setRows((r) => {
      const j = i + d;
      if (j < 0 || j >= r.length) return r;
      const c = [...r];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });
  const add = () => {
    const key = counter.current++;
    setRows((r) => (r.length >= max ? r : [...r, { key, value: "" }]));
  };

  return (
    <div className="grid gap-2">
      <div>
        <p className="text-sm text-muted">{label}</p>
        {hint && <p className="text-xs text-muted/70">{hint}</p>}
      </div>
      {rows.map((r, i) => (
        <div key={r.key} className="flex items-start gap-1.5">
          {multiline ? (
            <textarea
              className={inputCls}
              name={name}
              rows={2}
              value={r.value}
              placeholder={placeholder}
              maxLength={500}
              onChange={(e) => update(r.key, e.target.value)}
              aria-label={`${label} ${i + 1}`}
            />
          ) : (
            <input
              className={inputCls}
              name={name}
              value={r.value}
              placeholder={placeholder}
              maxLength={500}
              onChange={(e) => update(r.key, e.target.value)}
              aria-label={`${label} ${i + 1}`}
            />
          )}
          <button type="button" className={btnIcon} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">
            <ArrowUp size={16} />
          </button>
          <button
            type="button"
            className={btnIcon}
            onClick={() => move(i, 1)}
            disabled={i === rows.length - 1}
            aria-label="Move down"
          >
            <ArrowDown size={16} />
          </button>
          <button type="button" className={btnIcon} onClick={() => remove(r.key)} aria-label="Remove">
            <X size={16} />
          </button>
        </div>
      ))}
      <div>
        <button type="button" className={btnGhost} onClick={add} disabled={rows.length >= max}>
          <Plus size={14} /> Add
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
