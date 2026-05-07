# WhatsApp Export Parser Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a client-only Next.js + TypeScript web app that parses an uploaded WhatsApp `.txt` export in-memory (via Web Worker) and shows only messages where a selected sender tagged `@⁨Pawan Raphacure⁩`, including multi-line message bodies.

**Architecture:** The UI gates access behind file upload. Parsing happens in a Web Worker to keep the UI responsive, producing a typed message list plus sender/tag indexes. Filtering runs on derived indexes and day-based date keys for timezone-agnostic date ranges.

**Tech Stack:** Next.js (App Router), React, TypeScript (strict), Tailwind CSS, shadcn/ui (optional), Web Workers, Vitest, @tanstack/react-virtual.

---

## Repository Notes

- Current directory is greenfield (no Next.js project yet): `/Users/ankur/Web Dev/RaphaCure/rapha-dev-analytics`.
- Sample export: `/Users/ankur/Web Dev/RaphaCure/rapha-dev-analytics/chat-export-sample.txt`.

## File Structure (Planned)

- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `postcss.config.mjs`, `tailwind.config.ts`
- Create: `app/layout.tsx`, `app/page.tsx`, `app/globals.css`
- Create: `src/types/chat.ts`
- Create: `src/lib/chat/normalize.ts`
- Create: `src/lib/chat/tag.ts`
- Create: `src/lib/chat/date.ts`
- Create: `src/lib/chat/parser.ts`
- Create: `src/lib/chat/exclusions.ts`
- Create: `src/workers/chatParser.worker.ts`
- Create: `src/components/uploader.tsx`
- Create: `src/components/sender-select.tsx`
- Create: `src/components/date-range.tsx`
- Create: `src/components/analytics-summary.tsx`
- Create: `src/components/message-list.tsx`
- Create: `src/lib/chat/indexes.ts`
- Test: `src/lib/chat/parser.test.ts`
- Test: `src/lib/chat/tag.test.ts`
- Test: `src/lib/chat/date.test.ts`

## Task 1: Scaffold Next.js + TypeScript + Tailwind

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `app/layout.tsx`, `app/page.tsx`, `app/globals.css`

- [ ] **Step 1: Initialize Next.js app (TypeScript, App Router)**

Run:

```bash
cd "/Users/ankur/Web Dev/RaphaCure/rapha-dev-analytics"
npm create next-app@latest . -- --ts --app --eslint --no-src-dir --tailwind
```

Expected: project files created (app router, tsconfig, tailwind).

- [ ] **Step 2: Run dev server smoke test**

Run:

```bash
npm run dev
```

Expected: Next dev server starts and `/` renders.

- [ ] **Step 3: Ensure strict TS is on**

Verify in `tsconfig.json` that:

```json
{
  "compilerOptions": {
    "strict": true
  }
}
```

- [ ] **Step 4: Commit**

```bash
git init
git add .
git commit -m "chore: scaffold nextjs app"
```

## Task 2: Define Types + Exclusion Rules

**Files:**
- Create: `src/types/chat.ts`
- Create: `src/lib/chat/exclusions.ts`
- Modify: `tsconfig.json` (only if needed for `src/` path alias)

- [ ] **Step 1: Add chat types**

Create `src/types/chat.ts`:

```ts
export type DateKey = `${number}-${string}-${string}`;

export type ParsedMessage = {
  id: string;
  sender: string | null;
  timestampLocal: Date;
  dateKey: DateKey;
  text: string;
  hasPawanTag: boolean;
};

export type ChatIndexes = {
  sendersWhoTagged: string[];
  messagesBySenderTagged: Record<string, ParsedMessage[]>;
};

export type ChatParseResult = {
  messages: ParsedMessage[];
  indexes: ChatIndexes;
  stats: {
    totalLines: number;
    totalMessages: number;
    totalUserMessages: number;
    totalTagged: number;
  };
};

export type FilterState = {
  selectedSender: string;
  startDate?: DateKey;
  endDate?: DateKey;
};
```

- [ ] **Step 2: Add exclusion helpers**

Create `src/lib/chat/exclusions.ts`:

```ts
const EXACT_EXCLUSIONS = new Set<string>(["<Media omitted>", "Waiting for this message"]);

export function isExcludedMessageText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length === 0) return true;
  return EXACT_EXCLUSIONS.has(trimmed);
}

export function isSystemLine(body: string): boolean {
  return !body.includes(":");
}
```

- [ ] **Step 3: Run typecheck**

Run:

```bash
npm run lint
npm run build
```

Expected: success.

- [ ] **Step 4: Commit**

```bash
git add src/types/chat.ts src/lib/chat/exclusions.ts
git commit -m "feat: add chat types and exclusion rules"
```

## Task 3: Implement Normalization + Tag Matching

**Files:**
- Create: `src/lib/chat/normalize.ts`
- Create: `src/lib/chat/tag.ts`
- Test: `src/lib/chat/tag.test.ts`

- [ ] **Step 1: Add normalize helper**

Create `src/lib/chat/normalize.ts`:

```ts
export function stripUnicodeIsolates(input: string): string {
  return input.replaceAll("\u2068", "").replaceAll("\u2069", "");
}
```

- [ ] **Step 2: Add tag matcher**

Create `src/lib/chat/tag.ts`:

```ts
import { stripUnicodeIsolates } from "./normalize";

const CANONICAL = "@⁨Pawan Raphacure⁩";
const NORMALIZED = "@Pawan Raphacure";

export function hasPawanTag(text: string): boolean {
  if (text.includes(CANONICAL)) return true;
  const normalizedText = stripUnicodeIsolates(text);
  return normalizedText.includes(NORMALIZED);
}
```

- [ ] **Step 3: Write tag tests**

Create `src/lib/chat/tag.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { hasPawanTag } from "./tag";

describe("hasPawanTag", () => {
  it("matches canonical unicode isolate form", () => {
    expect(hasPawanTag("@⁨Pawan Raphacure⁩ hi")).toBe(true);
  });

  it("matches normalized form after stripping isolates", () => {
    expect(hasPawanTag("@\u2068Pawan Raphacure\u2069 hi")).toBe(true);
  });

  it("does not match when absent", () => {
    expect(hasPawanTag("hello")).toBe(false);
  });
});
```

- [ ] **Step 4: Run tests**

Add vitest:

```bash
npm i -D vitest @types/node
```

Add scripts in `package.json`:

```json
{
  "scripts": {
    "test": "vitest",
    "test:run": "vitest run"
  }
}
```

Run:

```bash
npm run test:run
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/chat/normalize.ts src/lib/chat/tag.ts src/lib/chat/tag.test.ts package.json
git commit -m "feat: add pawan tag detection"
```

## Task 4: Date Helpers (Timezone-Agnostic Day Keys)

**Files:**
- Create: `src/lib/chat/date.ts`
- Test: `src/lib/chat/date.test.ts`

- [ ] **Step 1: Implement date key helpers**

Create `src/lib/chat/date.ts`:

```ts
import type { DateKey } from "@/src/types/chat";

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
```

- [ ] **Step 2: Write tests**

Create `src/lib/chat/date.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { isDateKeyInRange } from "./date";

describe("isDateKeyInRange", () => {
  it("includes within range", () => {
    expect(isDateKeyInRange("2026-02-03", "2026-02-01", "2026-02-05")).toBe(true);
  });

  it("excludes below start", () => {
    expect(isDateKeyInRange("2026-02-01", "2026-02-02", "2026-02-05")).toBe(false);
  });

  it("excludes above end", () => {
    expect(isDateKeyInRange("2026-02-06", "2026-02-02", "2026-02-05")).toBe(false);
  });
});
```

- [ ] **Step 3: Run tests**

Run:

```bash
npm run test:run
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/lib/chat/date.ts src/lib/chat/date.test.ts
git commit -m "feat: add date key range filtering"
```

## Task 5: Core Parser (Pure Function) + Tests (Multi-line)

**Files:**
- Create: `src/lib/chat/parser.ts`
- Test: `src/lib/chat/parser.test.ts`

- [ ] **Step 1: Write parser tests first**

Create `src/lib/chat/parser.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { parseWhatsAppExport } from "./parser";

describe("parseWhatsAppExport", () => {
  it("parses multi-line messages until next date header", () => {
    const input = [
      "03/02/2026, 6:34 pm - Aswanth RCure: @\u2068Pawan Raphacure\u2069 ",
      "Started working on new checkout page design.",
      "03/02/2026, 6:58 pm - Ankur Sarkar: @\u2068Pawan Raphacure\u2069 fixed checkout page issues",
    ].join("\n");

    const out = parseWhatsAppExport(input);
    expect(out.messages.length).toBe(2);
    expect(out.messages[0]?.sender).toBe("Aswanth RCure");
    expect(out.messages[0]?.hasPawanTag).toBe(true);
    expect(out.messages[0]?.text).toBe("@\u2068Pawan Raphacure\u2069 \nStarted working on new checkout page design.");
  });

  it("ignores system lines without sender", () => {
    const input = ["23/01/2026, 3:41 pm - You were added"].join("\n");
    const out = parseWhatsAppExport(input);
    expect(out.messages.length).toBe(0);
  });

  it("excludes media omitted", () => {
    const input = ["21/01/2026, 11:44 pm - Pawan Raphacure: <Media omitted>"].join("\n");
    const out = parseWhatsAppExport(input);
    expect(out.messages.length).toBe(0);
  });
});
```

- [ ] **Step 2: Implement the parser**

Create `src/lib/chat/parser.ts`:

```ts
import type { ChatParseResult, ParsedMessage } from "@/src/types/chat";
import { toDateKeyLocal } from "./date";
import { isExcludedMessageText, isSystemLine } from "./exclusions";
import { hasPawanTag } from "./tag";

type HeaderMatch = {
  dateRaw: string;
  timeRaw: string;
  bodyRaw: string;
};

const HEADER_RE =
  /^(\d{1,2}\/\d{1,2}\/\d{4}),\s+(\d{1,2}:\d{2})\s*([AaPp][Mm])\s+-\s+([\s\S]*)$/;

function normalizeMeridiem(input: string): "am" | "pm" {
  return input.toLowerCase() === "am" ? "am" : "pm";
}

function parseHeader(line: string): HeaderMatch | null {
  const normalized = line.replaceAll("\u202f", " ").replaceAll("\u00a0", " ");
  const m = normalized.match(HEADER_RE);
  if (!m) return null;
  return { dateRaw: m[1]!, timeRaw: `${m[2]!} ${normalizeMeridiem(m[3]!)}`, bodyRaw: m[4]! };
}

function parseTimestampLocal(dateRaw: string, timeRaw: string): Date {
  const [dd, mm, yyyy] = dateRaw.split("/").map((p) => Number(p));
  const [hhmm, meridiem] = timeRaw.split(" ");
  const [hStr, mStr] = (hhmm ?? "").split(":");
  let h = Number(hStr);
  const min = Number(mStr);
  const mer = (meridiem ?? "am").toLowerCase();
  if (mer === "pm" && h < 12) h += 12;
  if (mer === "am" && h === 12) h = 0;
  return new Date(yyyy ?? 1970, (mm ?? 1) - 1, dd ?? 1, h, min, 0, 0);
}

function parseSenderAndText(bodyRaw: string): { sender: string | null; firstText: string } {
  const idx = bodyRaw.indexOf(": ");
  if (idx === -1) return { sender: null, firstText: bodyRaw };
  const sender = bodyRaw.slice(0, idx).trim();
  const firstText = bodyRaw.slice(idx + 2);
  return { sender: sender.length ? sender : null, firstText };
}

export function parseWhatsAppExport(input: string): ChatParseResult {
  const lines = input.split(/\r?\n/);
  const messages: ParsedMessage[] = [];

  let currentHeader: HeaderMatch | null = null;
  let currentSender: string | null = null;
  let currentTimestamp: Date | null = null;
  let currentTextParts: string[] = [];

  const flush = () => {
    if (!currentHeader || !currentTimestamp) return;
    if (!currentSender) return;
    const text = currentTextParts.join("\n");
    if (isExcludedMessageText(text)) return;
    const tagged = hasPawanTag(text);
    const msg: ParsedMessage = {
      id: `${currentTimestamp.getTime()}-${messages.length}`,
      sender: currentSender,
      timestampLocal: currentTimestamp,
      dateKey: toDateKeyLocal(currentTimestamp),
      text,
      hasPawanTag: tagged,
    };
    messages.push(msg);
  };

  for (const line of lines) {
    const header = parseHeader(line);
    if (header) {
      flush();
      currentHeader = header;
      if (isSystemLine(header.bodyRaw)) {
        currentSender = null;
        currentTimestamp = null;
        currentTextParts = [];
        continue;
      }
      const ts = parseTimestampLocal(header.dateRaw, header.timeRaw);
      const parsed = parseSenderAndText(header.bodyRaw);
      currentSender = parsed.sender;
      currentTimestamp = ts;
      currentTextParts = [parsed.firstText];
      continue;
    }
    if (currentHeader) currentTextParts.push(line);
  }
  flush();

  const totalUserMessages = messages.length;
  const totalTagged = messages.filter((m) => m.hasPawanTag).length;

  const taggers = new Set<string>();
  const messagesBySenderTagged: Record<string, ParsedMessage[]> = {};
  for (const m of messages) {
    if (!m.hasPawanTag || !m.sender) continue;
    taggers.add(m.sender);
    (messagesBySenderTagged[m.sender] ??= []).push(m);
  }

  return {
    messages,
    indexes: { sendersWhoTagged: Array.from(taggers).sort(), messagesBySenderTagged },
    stats: {
      totalLines: lines.length,
      totalMessages: messages.length,
      totalUserMessages,
      totalTagged,
    },
  };
}
```

- [ ] **Step 3: Run parser tests**

Run:

```bash
npm run test:run
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add src/lib/chat/parser.ts src/lib/chat/parser.test.ts
git commit -m "feat: add whatsapp export parser"
```

## Task 6: Web Worker Wrapper

**Files:**
- Create: `src/workers/chatParser.worker.ts`

- [ ] **Step 1: Implement worker**

Create `src/workers/chatParser.worker.ts`:

```ts
import { parseWhatsAppExport } from "@/src/lib/chat/parser";
import type { ChatParseResult } from "@/src/types/chat";

export type WorkerRequest =
  | { type: "parse"; text: string }
  | { type: "cancel" };

export type WorkerResponse =
  | { type: "progress"; progress: number }
  | { type: "result"; result: ChatParseResult }
  | { type: "error"; message: string };

let canceled = false;

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (msg.type === "cancel") {
    canceled = true;
    return;
  }
  if (msg.type !== "parse") return;
  canceled = false;
  try {
    (self as unknown as Worker).postMessage({ type: "progress", progress: 0.1 } satisfies WorkerResponse);
    if (canceled) return;
    const result = parseWhatsAppExport(msg.text);
    (self as unknown as Worker).postMessage({ type: "progress", progress: 1 } satisfies WorkerResponse);
    (self as unknown as Worker).postMessage({ type: "result", result } satisfies WorkerResponse);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    (self as unknown as Worker).postMessage({ type: "error", message } satisfies WorkerResponse);
  }
};
```

- [ ] **Step 2: Add Next config for worker bundling**

If needed, add/verify in `next.config.ts`:

```ts
const nextConfig = {};
export default nextConfig;
```

Use `new Worker(new URL("../workers/chatParser.worker.ts", import.meta.url))` in UI; Next 13+ supports this pattern in many setups.

- [ ] **Step 3: Commit**

```bash
git add src/workers/chatParser.worker.ts next.config.ts
git commit -m "feat: add web worker for parsing"
```

## Task 7: Upload Gate UI (Upload → Parse → Show Dashboard)

**Files:**
- Modify: `app/page.tsx`
- Create: `src/components/uploader.tsx`

- [ ] **Step 1: Implement uploader component**

Create `src/components/uploader.tsx`:

```tsx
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
```

- [ ] **Step 2: Wire upload gating in page**

Modify `app/page.tsx`:

```tsx
"use client";

import { useMemo, useRef, useState } from "react";
import { Uploader } from "@/src/components/uploader";
import type { ChatParseResult } from "@/src/types/chat";
import type { WorkerRequest, WorkerResponse } from "@/src/workers/chatParser.worker";

export default function Page() {
  const workerRef = useRef<Worker | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ChatParseResult | null>(null);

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
    try {
      const text = await file.text();
      const w = ensureWorker();
      w.postMessage({ type: "parse", text } satisfies WorkerRequest);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to read file");
      setProgress(null);
    }
  };

  const senders = useMemo(() => result?.indexes.sendersWhoTagged ?? [], [result]);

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
        <p className="mt-1 text-sm text-neutral-600">Showing taggers: {senders.length}</p>
      </header>
      <div className="mx-auto max-w-3xl p-6 text-sm">Next tasks will add sender dropdown, date range, analytics, and message list.</div>
    </main>
  );
}
```

- [ ] **Step 3: Run dev + manual check**

Run:

```bash
npm run dev
```

Manual:
- Upload a `.txt` file
- See progress
- After parse, see tagger count

- [ ] **Step 4: Commit**

```bash
git add app/page.tsx src/components/uploader.tsx
git commit -m "feat: gate app behind upload and parse in worker"
```

## Task 8: Sender Dropdown + Date Range + Filtering

**Files:**
- Create: `src/components/sender-select.tsx`
- Create: `src/components/date-range.tsx`
- Create: `src/lib/chat/indexes.ts`
- Modify: `app/page.tsx`

- [ ] **Step 1: Add filter helpers**

Create `src/lib/chat/indexes.ts`:

```ts
import type { DateKey, ParsedMessage } from "@/src/types/chat";
import { isDateKeyInRange } from "./date";

export function filterTaggedMessagesForSender(
  messagesBySenderTagged: Record<string, ParsedMessage[]>,
  sender: string,
  startDate?: DateKey,
  endDate?: DateKey
): ParsedMessage[] {
  const list = messagesBySenderTagged[sender] ?? [];
  return list.filter((m) => isDateKeyInRange(m.dateKey, startDate, endDate));
}
```

- [ ] **Step 2: Sender dropdown component**

Create `src/components/sender-select.tsx`:

```tsx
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
```

- [ ] **Step 3: Date range component**

Create `src/components/date-range.tsx`:

```tsx
"use client";

import type { DateKey } from "@/src/types/chat";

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
```

- [ ] **Step 4: Wire into page and validate range**

In `app/page.tsx`, after parse:
- default `selectedSender` to first `sendersWhoTagged[0]`
- keep `startDate/endDate` state
- set error if `startDate && endDate && endDate < startDate`
- compute `filtered = filterTaggedMessagesForSender(...)`

- [ ] **Step 5: Commit**

```bash
git add src/components/sender-select.tsx src/components/date-range.tsx src/lib/chat/indexes.ts app/page.tsx
git commit -m "feat: add sender dropdown and date filtering"
```

## Task 9: Virtualized Message List

**Files:**
- Create: `src/components/message-list.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Install react-virtual**

Run:

```bash
npm i @tanstack/react-virtual
```

- [ ] **Step 2: Implement message list**

Create `src/components/message-list.tsx`:

```tsx
"use client";

import { useMemo, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { ParsedMessage } from "@/src/types/chat";

type Props = {
  items: ParsedMessage[];
};

export function MessageList({ items }: Props) {
  const parentRef = useRef<HTMLDivElement | null>(null);

  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 92,
    overscan: 12,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();
  const totalSize = rowVirtualizer.getTotalSize();

  const rendered = useMemo(() => virtualItems.map((v) => ({ v, m: items[v.index]! })), [virtualItems, items]);

  return (
    <div ref={parentRef} className="h-[70dvh] overflow-auto rounded-md border border-neutral-200">
      <div style={{ height: totalSize, position: "relative" }}>
        {rendered.map(({ v, m }) => (
          <div
            key={m.id}
            style={{ position: "absolute", top: 0, left: 0, width: "100%", transform: `translateY(${v.start}px)` }}
            className="border-b border-neutral-100 p-3"
          >
            <div className="flex items-baseline justify-between gap-3">
              <div className="text-sm font-semibold">{m.sender}</div>
              <div className="text-xs text-neutral-500">
                {m.dateKey} {m.timestampLocal.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
            <pre className="mt-2 whitespace-pre-wrap text-sm text-neutral-800">{m.text}</pre>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Wire list into page**

In `app/page.tsx`, render:

```tsx
<MessageList items={filtered} />
```

- [ ] **Step 4: Commit**

```bash
git add src/components/message-list.tsx app/page.tsx package.json
git commit -m "feat: virtualized message list"
```

## Task 10: Analytics Summary

**Files:**
- Create: `src/components/analytics-summary.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Implement summary component**

Create `src/components/analytics-summary.tsx`:

```tsx
"use client";

type Props = {
  selectedSender: string;
  taggedCount: number;
  totalTaggers: number;
};

export function AnalyticsSummary({ selectedSender, taggedCount, totalTaggers }: Props) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <div className="rounded-md border border-neutral-200 p-3">
        <div className="text-xs text-neutral-600">Selected sender</div>
        <div className="mt-1 text-sm font-semibold">{selectedSender}</div>
      </div>
      <div className="rounded-md border border-neutral-200 p-3">
        <div className="text-xs text-neutral-600">Tagged messages (filtered)</div>
        <div className="mt-1 text-sm font-semibold">{taggedCount}</div>
      </div>
      <div className="rounded-md border border-neutral-200 p-3">
        <div className="text-xs text-neutral-600">Taggers in chat</div>
        <div className="mt-1 text-sm font-semibold">{totalTaggers}</div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Wire into page**

Place summary above the message list using filtered count and sender list length.

- [ ] **Step 3: Commit**

```bash
git add src/components/analytics-summary.tsx app/page.tsx
git commit -m "feat: analytics summary"
```

## Task 11: End-to-End Manual Validation with Sample File

**Files:**
- None (manual validation)

- [ ] **Step 1: Run dev server**

```bash
npm run dev
```

- [ ] **Step 2: Upload `chat-export-sample.txt`**

Manual expectations:
- Sender dropdown includes at least `Aswanth RCure` and `Ankur Sarkar` (and other taggers present).
- Selecting `Aswanth RCure` shows an entry where message text is multi-line:
  - First line contains `@⁨Pawan Raphacure⁩`
  - Next line contains `Started working on new checkout page design.`

## Self-Review Against Spec

- Upload-gated UX: covered in Task 7.
- Web Worker parsing: Task 6 + Task 7.
- Multi-line messages until next date header: parser in Task 5.
- Pawan tag matching without JIDs: Task 3.
- Dropdown only taggers: parse indexes in Task 5 + UI in Task 8.
- Date range filtering day-based: Task 4 + Task 8.
- Virtualized list: Task 9.
- Tests: Tasks 3–5.

