"use client";

import { useMemo, useRef, useState } from "react";
import { AnalyticsSummary } from "@/src/components/analytics-summary";
import { DateRange } from "@/src/components/date-range";
import { MessageList } from "@/src/components/message-list";
import { SenderSelect } from "@/src/components/sender-select";
import { Uploader } from "@/src/components/uploader";
import { filterTaggedMessagesForSender } from "@/src/lib/chat/indexes";
import { countWorkingDaysInclusive } from "@/src/lib/chat/working-days";
import type { DateKey } from "@/src/types/chat";
import type { ChatParseResult } from "@/src/types/chat";
import type { WorkerRequest, WorkerResponse } from "@/src/workers/chatParser.worker";

export default function Page() {
  const workerRef = useRef<Worker | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ChatParseResult | null>(null);
  const [selectedSender, setSelectedSender] = useState<string>("");
  const [startDate, setStartDate] = useState<DateKey | undefined>(undefined);
  const [endDate, setEndDate] = useState<DateKey | undefined>(undefined);
  const [fixLogsOnly, setFixLogsOnly] = useState<boolean>(false);

  const isParsing = progress !== null && progress < 1;

  const ensureWorker = () => {
    if (workerRef.current) return workerRef.current;
    const w = new Worker(new URL("../src/workers/chatParser.worker.ts", import.meta.url), { type: "module" });
    w.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      if (msg.type === "progress") setProgress(msg.progress);
      if (msg.type === "result") {
        setProgress(1);
        setResult(msg.result);
        setSelectedSender(msg.result.indexes.sendersWhoTagged[0] ?? "");
      }
      if (msg.type === "error") {
        setError(msg.message);
        setProgress(null);
      }
    };
    workerRef.current = w;
    return w;
  };

  const onFile = async (file: File) => {
    setError(null);
    setResult(null);
    setProgress(0);
    setSelectedSender("");
    setStartDate(undefined);
    setEndDate(undefined);
    setFixLogsOnly(false);
    try {
      const text = await file.text();
      const w = ensureWorker();
      w.postMessage({ type: "parse", text } satisfies WorkerRequest);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to read file");
      setProgress(null);
    }
  };

  const senders = useMemo(() => {
    if (!result) return [];
    const base = result.indexes.sendersWhoTagged;
    if (!fixLogsOnly) return base;
    return base.filter((s) => (result.indexes.messagesBySenderTagged[s] ?? []).some((m) => m.isFixLog));
  }, [result, fixLogsOnly]);

  const dateError = useMemo(() => {
    if (startDate && endDate && endDate < startDate) return "End date must be on or after start date.";
    return null;
  }, [startDate, endDate]);

  const filtered = useMemo(() => {
    if (!result) return [];
    if (!selectedSender) return [];
    if (dateError) return [];
    return filterTaggedMessagesForSender(result.indexes.messagesBySenderTagged, selectedSender, startDate, endDate, fixLogsOnly);
  }, [result, selectedSender, startDate, endDate, fixLogsOnly, dateError]);

  const filteredFixItemsCount = useMemo(() => {
    if (!fixLogsOnly) return 0;
    let sum = 0;
    for (const m of filtered) sum += m.fixCount;
    return sum;
  }, [filtered, fixLogsOnly]);

  const avgFixesPerWorkingDay = useMemo(() => {
    if (!fixLogsOnly) return 0;
    if (!filteredFixItemsCount) return 0;
    const minDate = startDate ?? filtered.reduce<DateKey | null>((acc, m) => (acc === null || m.dateKey < acc ? m.dateKey : acc), null);
    const maxDate = endDate ?? filtered.reduce<DateKey | null>((acc, m) => (acc === null || m.dateKey > acc ? m.dateKey : acc), null);
    if (!minDate || !maxDate) return 0;
    const workingDays = countWorkingDaysInclusive(minDate, maxDate);
    if (!workingDays) return 0;
    return filteredFixItemsCount / workingDays;
  }, [fixLogsOnly, filtered, filteredFixItemsCount, startDate, endDate]);

  if (!result) {
    return (
      <main className="min-h-dvh bg-white text-black">
        <header className="mx-auto max-w-xl p-6">
          <h1 className="text-2xl font-bold">Rapha Dev Analytics</h1>
          <p className="mt-1 text-sm text-neutral-600">Upload an exported WhatsApp chat to start.</p>
        </header>
        <Uploader onFile={onFile} disabled={isParsing} error={error} />
        {progress !== null ? (
          <div className="mx-auto max-w-xl px-6 pb-10 text-sm text-neutral-700">Parsing… {Math.round(progress * 100)}%</div>
        ) : null}
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-white text-black">
      <header className="mx-auto max-w-3xl p-6">
        <h1 className="text-2xl font-bold">Rapha Dev Analytics</h1>
        <p className="mt-1 text-sm text-neutral-600">Taggers in chat: {senders.length}</p>
      </header>
      <div className="mx-auto max-w-3xl space-y-6 p-6">
        <AnalyticsSummary
          selectedSender={selectedSender}
          filteredCount={filtered.length}
          totalTaggers={senders.length}
          totalInChat={fixLogsOnly ? result.stats.totalFixItemsTagged : result.stats.totalTagged}
          fixLogsOnly={fixLogsOnly}
          filteredFixItemsCount={filteredFixItemsCount}
          avgFixesPerWorkingDay={avgFixesPerWorkingDay}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <SenderSelect senders={senders} value={selectedSender} onChange={setSelectedSender} />
          <DateRange
            startDate={startDate}
            endDate={endDate}
            error={dateError}
            onChange={(next) => {
              setStartDate(next.startDate);
              setEndDate(next.endDate);
            }}
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-neutral-700">
          <input
            type="checkbox"
            className="h-4 w-4"
            checked={fixLogsOnly}
            onChange={(e) => {
              const next = e.target.checked;
              setFixLogsOnly(next);
              if (!result) return;
              const base = result.indexes.sendersWhoTagged;
              const nextSenders = next
                ? base.filter((s) => (result.indexes.messagesBySenderTagged[s] ?? []).some((m) => m.isFixLog))
                : base;
              setSelectedSender((prev) => (prev && nextSenders.includes(prev) ? prev : (nextSenders[0] ?? "")));
            }}
          />
          Fix logs only (messages containing “-”)
        </label>
        {filtered.length ? (
          <MessageList items={filtered} />
        ) : (
          <div className="rounded-md border border-neutral-200 p-4 text-sm text-neutral-600">
            No tagged messages for this sender in the selected date range.
          </div>
        )}
      </div>
    </main>
  );
}
