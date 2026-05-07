import { stripUnicodeIsolates } from "./normalize";

const CANONICAL = "@⁨Pawan Raphacure⁩";
const NORMALIZED = "@Pawan Raphacure";

export function hasPawanTag(text: string): boolean {
  if (text.includes(CANONICAL)) return true;
  const normalizedText = stripUnicodeIsolates(text);
  return normalizedText.includes(NORMALIZED);
}

