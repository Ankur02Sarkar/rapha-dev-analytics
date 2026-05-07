import type { DateKey } from "../../types/chat";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function toDateKeyLocal(d: Date): DateKey {
  const yyyy = d.getFullYear();
  const mm = pad2(d.getMonth() + 1);
  const dd = pad2(d.getDate());
  return `${yyyy}-${mm}-${dd}` as DateKey;
}

export function isDateKeyInRange(dateKey: DateKey, start?: DateKey, end?: DateKey): boolean {
  if (start && dateKey < start) return false;
  if (end && dateKey > end) return false;
  return true;
}

