import type { DateKey } from "../../types/chat";

function fromDateKey(dateKey: DateKey): Date {
  const [y, m, d] = dateKey.split("-").map((p) => Number(p));
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 0, 0, 0, 0);
}

export function countWorkingDaysInclusive(start: DateKey, end: DateKey): number {
  const startDate = fromDateKey(start);
  const endDate = fromDateKey(end);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return 0;
  if (endDate < startDate) return 0;

  let count = 0;
  const d = new Date(startDate);
  while (d <= endDate) {
    const day = d.getDay();
    if (day >= 1 && day <= 5) count += 1;
    d.setDate(d.getDate() + 1);
  }
  return count;
}

