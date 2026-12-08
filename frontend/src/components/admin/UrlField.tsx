"use client";

import { useRef, useState, useTransition } from "react";
import { Upload } from "lucide-react";
import { uploadMedia } from "@/server/admin/upload";
import { btnGhost, inputCls } from "./ui";

/** Upload a file and report its public URL. Reusable outside of UrlField (e.g. gallery rows). */
export function UploadButton({
  onUploaded,
  kind = "image",
  label = "Upload",
  onError,
}: {
  onUploaded: (url: string) => void;
  kind?: "image" | "document";
  label?: string;
  onError?: (msg: string | null) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const accept = kind === "image" ? "image/png,image/jpeg,image/webp,image/gif" : "image/png,image/jpeg,image/webp,image/gif,application/pdf";

  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        hidden
        onChange={(ev) => {
          const file = ev.target.files?.[0];
          ev.target.value = "";
          if (!file) return;
          const fd = new FormData();
          fd.set("file", file);
          fd.set("kind", kind);
          onError?.(null);
          start(async () => {
            const r = await uploadMedia(fd);
            if (r.ok) onUploaded(r.url);
            else onError?.(r.error);
          });
        }}
      />
      <button type="button" className={btnGhost} disabled={pending} onClick={() => ref.current?.click()}>
        <Upload size={14} /> {pending ? "Uploading…" : label}
      </button>
    </>
  );
}

/** URL input with an optional upload button. Still submits as a normal `name` form field. */
export function UrlField({
  name,
  defaultValue,
  kind = "image",
  maxLength = 2048,
  placeholder = "https://…",
}: {
  name: string;
  defaultValue: string;
  kind?: "image" | "document";
  maxLength?: number;
  placeholder?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="grid gap-1.5">
      <div className="flex items-start gap-1.5">
        <input
          className={inputCls}
          name={name}
          type="url"
          value={value}
          maxLength={maxLength}
          placeholder={placeholder}
          onChange={(e) => setValue(e.target.value)}
        />
        <UploadButton kind={kind} onUploaded={setValue} onError={setError} />
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
