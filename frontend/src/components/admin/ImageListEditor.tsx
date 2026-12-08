"use client";

import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { btnGhost, btnIcon, inputCls } from "./ui";
import { UploadButton } from "./UrlField";

/** Gallery rows (URL + alt text). Submitted as parallel `imageUrl` / `imageAlt` fields. */
export function ImageListEditor({
  initial,
  max = 30,
  error,
}: {
  initial: { url: string; alt: string }[];
  max?: number;
  error?: string;
}) {
  const counter = useRef(initial.length);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [rows, setRows] = useState(() => initial.map((r, key) => ({ key, ...r })));

  const patch = (key: number, p: Partial<{ url: string; alt: string }>) =>
    setRows((r) => r.map((x) => (x.key === key ? { ...x, ...p } : x)));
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
    setRows((r) => (r.length >= max ? r : [...r, { key, url: "", alt: "" }]));
  };

  return (
    <div className="grid gap-2">
      <p className="text-sm text-muted">Project images</p>
      {rows.map((r, i) => (
        <div key={r.key} className="flex flex-wrap items-start gap-1.5 sm:flex-nowrap">
          <input
            className={inputCls}
            name="imageUrl"
            type="url"
            value={r.url}
            placeholder="https://…/image.png"
            maxLength={2048}
            onChange={(e) => patch(r.key, { url: e.target.value })}
            aria-label={`Image ${i + 1} URL`}
          />
          <UploadButton kind="image" onUploaded={(url) => patch(r.key, { url })} onError={setUploadError} />
          <input
            className={`${inputCls} sm:max-w-[16rem]`}
            name="imageAlt"
            value={r.alt}
            placeholder="Alt text"
            maxLength={200}
            onChange={(e) => patch(r.key, { alt: e.target.value })}
            aria-label={`Image ${i + 1} alt text`}
          />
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
          <button
            type="button"
            className={btnIcon}
            onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))}
            aria-label="Remove image"
          >
            <X size={16} />
          </button>
        </div>
      ))}
      <div>
        <button type="button" className={btnGhost} onClick={add} disabled={rows.length >= max}>
          <Plus size={14} /> Add image
        </button>
      </div>
      {uploadError && (
        <p role="alert" className="text-xs text-red-300">
          {uploadError}
        </p>
      )}
      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
