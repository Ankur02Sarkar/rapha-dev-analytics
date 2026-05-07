import type { DateKey, ParsedMessage } from "../../types/chat";
import { isDateKeyInRange } from "./date";

export function filterTaggedMessagesForSender(
  messagesBySenderTagged: Record<string, ParsedMessage[]>,
  sender: string,
  startDate?: DateKey,
  endDate?: DateKey,
  fixLogsOnly?: boolean
): ParsedMessage[] {
  const list = messagesBySenderTagged[sender] ?? [];
  return list.filter((m) => {
    if (fixLogsOnly && !m.isFixLog) return false;
    return isDateKeyInRange(m.dateKey, startDate, endDate);
  });
}
