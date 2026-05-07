export function countFixItems(text: string): number {
  const lines = text.split(/\r?\n/);
  let count = 0;
  for (const line of lines) {
    if (line.trimStart().startsWith("-")) count += 1;
  }
  return count;
}

