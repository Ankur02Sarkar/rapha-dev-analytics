import { parseWhatsAppExport } from "../lib/chat/parser";
import type { ChatParseResult } from "../types/chat";

export type WorkerRequest = { type: "parse"; text: string } | { type: "cancel" };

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
    self.postMessage({ type: "progress", progress: 0.1 } satisfies WorkerResponse);
    if (canceled) return;
    const result = parseWhatsAppExport(msg.text);
    self.postMessage({ type: "progress", progress: 1 } satisfies WorkerResponse);
    self.postMessage({ type: "result", result } satisfies WorkerResponse);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unknown error";
    self.postMessage({ type: "error", message } satisfies WorkerResponse);
  }
};

