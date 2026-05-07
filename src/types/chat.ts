export type DateKey = `${number}-${string}-${string}`;

export type ParsedMessage = {
  id: string;
  sender: string | null;
  timestampLocal: Date;
  dateKey: DateKey;
  text: string;
  hasPawanTag: boolean;
  isFixLog: boolean;
  fixCount: number;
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
    totalFixItemsTagged: number;
  };
};

export type FilterState = {
  selectedSender: string;
  startDate?: DateKey;
  endDate?: DateKey;
};
