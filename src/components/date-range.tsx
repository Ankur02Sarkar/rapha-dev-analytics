"use client";

import type { DateKey } from "../types/chat";

type Props = {
  startDate?: DateKey;
  endDate?: DateKey;
  onChange: (next: { startDate?: DateKey; endDate?: DateKey }) => void;
  error?: string | null;
};

export function DateRange({ startDate, endDate, onChange, error }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-neutral-600">Start date</span>
          <input
            type="date"
            className="h-10 rounded-md border border-neutral-300 bg-white px-3 text-sm"
            value={startDate ?? ""}
            onChange={(e) => onChange({ startDate: (e.target.value || undefined) as DateKey | undefined, endDate })}
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-neutral-600">End date</span>
          <input
            type="date"
            className="h-10 rounded-md border border-neutral-300 bg-white px-3 text-sm"
            value={endDate ?? ""}
            onChange={(e) => onChange({ startDate, endDate: (e.target.value || undefined) as DateKey | undefined })}
          />
        </label>
      </div>
      {error ? <div className="text-xs text-red-600">{error}</div> : null}
    </div>
  );
}

