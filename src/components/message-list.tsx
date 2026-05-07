"use client";

import { useMemo, useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { ParsedMessage } from "../types/chat";

type Props = {
  items: ParsedMessage[];
};

export function MessageList({ items }: Props) {
  const parentRef = useRef<HTMLDivElement | null>(null);

  const rowVirtualizer = useVirtualizer({
    count: items.length,
    getItemKey: (index) => items[index]?.id ?? index,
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
            key={v.key}
            data-index={v.index}
            ref={rowVirtualizer.measureElement}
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
