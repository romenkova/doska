import { addDays, zonedToUtc, type DeadlineValue } from "@doska/ui-kit"

interface IcsCard {
  id: string
  title: string
}

interface IcsContext {
  boardName?: string
  url?: string
}

/** One card as a single-event iCalendar file. */
export function cardToIcs(
  card: IcsCard,
  schedule: DeadlineValue,
  { boardName, url }: IcsContext = {}
): string {
  const deadline = schedule.deadline!
  // Google ignores URL, so the link goes in the description too.
  const description = [boardName, url].filter(Boolean).join("\n")
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Doska//Doska//EN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    // Stable, so re-importing replaces the event in apps that honour it.
    `UID:${card.id}@doska`,
    `DTSTAMP:${utcStamp(new Date())}`,
    ...eventTimes(schedule, deadline),
    `SUMMARY:${escapeText(card.title || "Untitled card")}`,
    ...(description ? [`DESCRIPTION:${escapeText(description)}`] : []),
    ...(url ? [`URL:${url}`] : []),
    // A deadline, not a meeting: don't mark the slot busy.
    "TRANSP:TRANSPARENT",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
  return lines.map(fold).join("\r\n") + "\r\n"
}

function eventTimes(schedule: DeadlineValue, deadline: string): string[] {
  const { startDate, startTime, deadlineTime } = schedule
  const zone = schedule.deadlineTz

  if (!zone || (!deadlineTime && !startTime)) {
    const start = (startDate ?? deadline).replaceAll("-", "")
    const end = addDays(deadline, 1).replaceAll("-", "")
    return [`DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`]
  }

  const end = deadlineTime
    ? zonedToUtc(deadline, deadlineTime, zone)
    : zonedToUtc(addDays(deadline, 1), "00:00", zone)
  // No start at all: a moment at the due time, which a lone DTSTART means.
  if (!startDate && !startTime) return [`DTSTART:${utcStamp(end)}`]

  const startDay = startDate ?? deadline
  const start = zonedToUtc(startDay, startTime ?? "00:00", zone)
  return [`DTSTART:${utcStamp(start)}`, `DTEND:${utcStamp(end)}`]
}

function utcStamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "")
}

function escapeText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n")
}

/** Splits a line into 75-octet chunks, continuation lines led by a space. */
function fold(line: string): string {
  const encoder = new TextEncoder()
  const chunks: string[] = []
  let chunk = ""
  let size = 0
  for (const char of line) {
    const bytes = encoder.encode(char).length
    const limit = chunks.length === 0 ? 75 : 74
    if (size + bytes > limit) {
      chunks.push(chunk)
      chunk = ""
      size = 0
    }
    chunk += char
    size += bytes
  }
  chunks.push(chunk)
  return chunks.join("\r\n ")
}
