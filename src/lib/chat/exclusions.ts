const EXACT_EXCLUSIONS = new Set<string>(["<Media omitted>", "Waiting for this message"]);

export function isExcludedMessageText(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length === 0) return true;
  return EXACT_EXCLUSIONS.has(trimmed);
}

export function isSystemLine(body: string): boolean {
  return !body.includes(":");
}

