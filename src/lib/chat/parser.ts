import type { ChatParseResult, ParsedMessage } from "../../types/chat";
import { toDateKeyLocal } from "./date";
import { isExcludedMessageText, isSystemLine } from "./exclusions";
import { countFixItems } from "./fix-log";
import { hasPawanTag } from "./tag";

type HeaderMatch = {
  dateRaw: string;
  timeRaw: string;
  bodyRaw: string;
};

const HEADER_RE =
  /^(\d{1,2}\/\d{1,2}\/\d{4}),\s+(\d{1,2}:\d{2})\s*([AaPp][Mm])\s+-\s+([\s\S]*)$/;

function parseHeader(line: string): HeaderMatch | null {
  const normalized = line.replaceAll("\u202f", " ").replaceAll("\u00a0", " ");
  const m = normalized.match(HEADER_RE);
  if (!m) return null;
  const meridiem = m[3]!.toLowerCase();
  return { dateRaw: m[1]!, timeRaw: `${m[2]!} ${meridiem}`, bodyRaw: m[4]! };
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
  if (idx !== -1) {
    const sender = bodyRaw.slice(0, idx).trim();
    const firstText = bodyRaw.slice(idx + 2);
    return { sender: sender.length ? sender : null, firstText };
  }

  const idx2 = bodyRaw.indexOf(":");
  if (idx2 !== -1) {
    const sender = bodyRaw.slice(0, idx2).trim();
    const firstText = bodyRaw.slice(idx2 + 1);
    return { sender: sender.length ? sender : null, firstText };
  }

  return { sender: null, firstText: bodyRaw };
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
    const fixCount = countFixItems(text);
    const isFixLog = fixCount > 0;
    messages.push({
      id: `${currentTimestamp.getTime()}-${messages.length}`,
      sender: currentSender,
      timestampLocal: currentTimestamp,
      dateKey: toDateKeyLocal(currentTimestamp),
      text,
      hasPawanTag: tagged,
      isFixLog,
      fixCount,
    });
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

  const taggers = new Set<string>();
  const messagesBySenderTagged: Record<string, ParsedMessage[]> = {};
  let totalTagged = 0;
  let totalFixLogsTagged = 0;
  for (const m of messages) {
    if (!m.hasPawanTag || !m.sender) continue;
    totalTagged += 1;
    if (m.isFixLog) totalFixLogsTagged += m.fixCount;
    taggers.add(m.sender);
    (messagesBySenderTagged[m.sender] ??= []).push(m);
  }

  return {
    messages,
    indexes: { sendersWhoTagged: Array.from(taggers).sort(), messagesBySenderTagged },
    stats: {
      totalLines: lines.length,
      totalMessages: messages.length,
      totalUserMessages: messages.length,
      totalTagged,
      totalFixItemsTagged: totalFixLogsTagged,
    },
  };
}
