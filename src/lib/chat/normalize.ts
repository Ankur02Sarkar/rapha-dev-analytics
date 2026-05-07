export function stripUnicodeIsolates(input: string): string {
  return input.replaceAll("\u2068", "").replaceAll("\u2069", "");
}

