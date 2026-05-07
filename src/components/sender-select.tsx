"use client";

type Props = {
  senders: string[];
  value: string;
  onChange: (sender: string) => void;
};

export function SenderSelect({ senders, value, onChange }: Props) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-neutral-600">Sender</span>
      <select
        className="h-10 rounded-md border border-neutral-300 bg-white px-3 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {senders.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
    </label>
  );
}

