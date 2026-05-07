"use client";

type Props = {
  selectedSender: string;
  filteredCount: number;
  totalTaggers: number;
  totalInChat: number;
  fixLogsOnly: boolean;
  filteredFixItemsCount: number;
  avgFixesPerWorkingDay: number;
};

export function AnalyticsSummary({
  selectedSender,
  filteredCount,
  totalTaggers,
  totalInChat,
  fixLogsOnly,
  filteredFixItemsCount,
  avgFixesPerWorkingDay,
}: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
      <div className="rounded-md border border-neutral-200 p-3">
        <div className="text-xs text-neutral-600">Selected sender</div>
        <div className="mt-1 text-sm font-semibold">{selectedSender || "—"}</div>
      </div>
      <div className="rounded-md border border-neutral-200 p-3">
        <div className="text-xs text-neutral-600">{fixLogsOnly ? "Fix logs (filtered)" : "Tagged messages (filtered)"}</div>
        <div className="mt-1 text-sm font-semibold">{filteredCount}</div>
      </div>
      <div className="rounded-md border border-neutral-200 p-3">
        <div className="text-xs text-neutral-600">{fixLogsOnly ? "Fix log taggers" : "Taggers in chat"}</div>
        <div className="mt-1 text-sm font-semibold">{totalTaggers}</div>
      </div>
      <div className="rounded-md border border-neutral-200 p-3">
        <div className="text-xs text-neutral-600">{fixLogsOnly ? "Fix logs (chat)" : "Tagged messages (chat)"}</div>
        <div className="mt-1 text-sm font-semibold">{totalInChat}</div>
      </div>
      {/* {fixLogsOnly ? (
        <>
          <div className="rounded-md border border-neutral-200 p-3">
            <div className="text-xs text-neutral-600">Fix items (filtered)</div>
            <div className="mt-1 text-sm font-semibold">{filteredFixItemsCount}</div>
          </div>
          <div className="rounded-md border border-neutral-200 p-3">
            <div className="text-xs text-neutral-600">Avg fixes / working day</div>
            <div className="mt-1 text-sm font-semibold">{avgFixesPerWorkingDay.toFixed(2)}</div>
          </div>
        </>
      ) : null} */}
    </div>
  );
}
