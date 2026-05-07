"use client";

import { useCallback, useRef, useState } from "react";

type Props = {
  onFile: (file: File) => void;
  disabled?: boolean;
  error?: string | null;
};

export function Uploader({ onFile, disabled, error }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const acceptFile = useCallback(
    (file: File | null | undefined) => {
      if (!file) return;
      if (!file.name.toLowerCase().endsWith(".txt")) return;
      onFile(file);
    },
    [onFile]
  );

  return (
    <div className="mx-auto max-w-xl space-y-3 p-6">
      <div
        className={[
          "rounded-lg border border-dashed p-8 text-center",
          isDragging ? "border-black bg-neutral-50" : "border-neutral-300",
          disabled ? "opacity-50" : "",
        ].join(" ")}
        onDragOver={(e) => {
          e.preventDefault();
          if (disabled) return;
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          if (disabled) return;
          setIsDragging(false);
          acceptFile(e.dataTransfer.files?.[0]);
        }}
      >
        <div className="text-lg font-semibold">Upload WhatsApp export (.txt)</div>
        <div className="mt-1 text-sm text-neutral-600">Drag & drop, or choose a file.</div>
        <button
          type="button"
          className="mt-4 rounded-md bg-black px-4 py-2 text-sm font-medium text-white"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          Choose file
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".txt,text/plain"
          className="hidden"
          onChange={(e) => acceptFile(e.currentTarget.files?.[0])}
        />
      </div>
      {error ? <div className="text-sm text-red-600">{error}</div> : null}
      <div className="text-xs text-neutral-500">Nothing is uploaded to a server. Data stays in-memory for this session.</div>
    </div>
  );
}

