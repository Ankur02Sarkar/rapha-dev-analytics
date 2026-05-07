# Rapha Dev Analytics — WhatsApp Export Parser (Design)

## Objective

Build a fully type-safe, stateless, client-only Next.js web app that parses an uploaded WhatsApp chat export (`.txt`) and shows analytics + a filtered view of messages where selected senders tagged Pawan.

## Constraints

- No backend, no auth, no DB, no file storage.
- All processing is client-side and ephemeral (memory only for current session).
- The site is gated by upload: dashboard is unavailable until a `.txt` export is uploaded and parsed.

## Inputs (Observed Sample)

Sample file: [chat-export-sample.txt](file:///Users/ankur/Web%20Dev/RaphaCure/rapha-dev-analytics/chat-export-sample.txt)

Observed patterns:

- New message line prefix:
  - `DD/MM/YYYY, h:mm am/pm - ...`
  - Example: `03/02/2026, 6:34 pm - Aswanth RCure: @⁨Pawan Raphacure⁩`
- Multi-line messages: message body continues on subsequent lines until the next date-prefixed line.
  - Example combined message: `@⁨Pawan Raphacure⁩\nStarted working on new checkout page design.`
- “You” can appear as a sender label and should be treated as a normal sender value.
- No JIDs are present; tagging is represented as `@⁨Pawan Raphacure⁩` (with Unicode isolates around the name).

## User-Facing Flow

1. Upload screen (drag/drop + file picker) accepts only `.txt`.
2. While parsing: show progress + ability to cancel/reset.
3. After parse completes:
   - Sender dropdown populated with unique senders who have at least one Pawan-tagged message (taggers only).
   - Date range filter (start/end day).
   - Messages list shows only messages from selected sender that contain the Pawan tag.

## Tag Detection

### Canonical match

Primary tag string in sample:

- `@⁨Pawan Raphacure⁩`

### Normalization

To avoid brittle Unicode mismatches, normalize message text and target tag by stripping Unicode isolate markers:

- Remove `\u2068` (FSI) and `\u2069` (PDI) from message text before matching.

Then match either:

- Exact canonical tag, OR
- Normalized equivalent `@Pawan Raphacure`

## Filtering Rules

The filtered dataset includes messages that satisfy all:

- `sender === selectedSender`
- `hasPawanTag === true`
- If date bounds are set: message day is within `[startDate, endDate]` (inclusive), comparing by `YYYY-MM-DD` keys (timezone-agnostic day filtering).

### Exclusions

Exclude from parsing outputs / analytics:

- System events without sender (e.g., `You were added`, `<name> was added`).
- Media placeholders like `<Media omitted>`.
- Placeholder texts like `Waiting for this message`.

## Parsing Strategy

### Architecture

- Parse in a Web Worker to prevent UI freezes on 10MB+ exports.
- Worker emits:
  - incremental progress updates
  - final parse result (messages + derived indexes)

### Message Boundary Detection

Treat a line as a new message header if it matches a “date-time prefix” regex.

Minimum supported (based on sample):

- `^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4}),\\s+(\\d{1,2}):(\\d{2})\\s*([AaPp][Mm])\\s+-\\s+`

Notes:

- Allow Unicode spaces between time and `am/pm`.
- A message header may contain:
  - `- <sender>: <text>` for user messages
  - `- <system text>` for system messages

### Multi-line Handling

- When a header line is detected, flush any currently buffered message.
- Append subsequent non-header lines to the current message text with `\n`.

## Data Model (TypeScript)

### `ParsedMessage`

- `id: string`
- `sender: string | null`
- `timestampLocal: Date`
- `dateKey: string` (`YYYY-MM-DD`)
- `text: string` (multi-line preserved)
- `raw: string` (exact concatenated payload for debugging UI, optional to keep)
- `hasPawanTag: boolean`

### `ChatAnalytics`

- `totalMessages: number`
- `totalUserMessages: number`
- `totalTagged: number`
- `taggedBySender: Record<string, number>`
- `sendersWhoTagged: string[]`

### `FilterState`

- `selectedSender: string`
- `startDate?: string` (`YYYY-MM-DD`)
- `endDate?: string` (`YYYY-MM-DD`)

## Derived Indexes (For Fast UI)

Compute after parsing:

- `sendersWhoTagged`: unique senders with ≥1 `hasPawanTag` message.
- `messagesBySenderTagged`: `Map<sender, ParsedMessage[]>` to avoid repeatedly filtering large arrays.

## UI Components

- `Uploader`: drag/drop + file picker, validates `.txt`, shows errors.
- `ParsingProgress`: worker progress + cancel/reset.
- `SenderSelect`: dropdown populated from `sendersWhoTagged`.
- `DateRange`: day pickers + validation (end >= start).
- `AnalyticsSummary`: counts for selected sender and overall.
- `MessageList`: virtualized list of filtered messages.

## Performance

- Use Web Worker for parsing.
- Use virtualization for message rendering.
- Prefer derived sender/tag maps over repeated full-array scans.

## Testing

Unit tests for parsing and filtering utilities:

- Detect message boundaries with sample formats.
- Multi-line messages: ensure text includes `\n` until next header.
- Tag matching with and without Unicode isolates.
- Exclusion rules for system/media/waiting messages.
- Date filtering by day keys.

## Open Questions (For Later)

- Additional format support: iOS bracket formats, 24-hour time, MM/DD/YYYY exports.
- Handling edited markers like `<This message was edited>`: keep as-is in text vs. strip.

