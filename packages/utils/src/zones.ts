let chosenZone: string | null = null
const listeners = new Set<() => void>()

/** The IANA zone this device runs in, e.g. `Europe/Berlin`. */
export function deviceTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

/** The zone the user sees times in: their chosen one, or the device's. */
export function localTimeZone(): string {
  return chosenZone ?? deviceTimeZone()
}

/** `null` goes back to the device's zone. */
export function setTimeZone(zone: string | null): void {
  chosenZone = zone
  for (const listener of listeners) listener()
}

export function subscribeTimeZone(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function isTimeZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone })
    return true
  } catch {
    return false
  }
}

const formatters = new Map<string, Intl.DateTimeFormat>()

function formatterFor(zone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(zone)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
    formatters.set(zone, formatter)
  }
  return formatter
}

function partsOf(instant: number, zone: string) {
  const parts = formatterFor(zone).formatToParts(new Date(instant))
  const part = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "00"
  return {
    year: part("year"),
    month: part("month"),
    day: part("day"),
    hour: part("hour"),
    minute: part("minute"),
    second: part("second"),
  }
}

/** What a clock in `zone` reads at `instant`: `YYYY-MM-DD` and `HH:MM`. */
export function wallClock(
  instant: number,
  zone: string
): { date: string; time: string } {
  const p = partsOf(instant, zone)
  return {
    date: `${p.year}-${p.month}-${p.day}`,
    time: `${p.hour}:${p.minute}`,
  }
}

/** How far `zone`'s clock is ahead of UTC at `instant`, in ms. */
function offsetOf(instant: number, zone: string): number {
  const p = partsOf(instant, zone)
  const asUtc = Date.UTC(
    Number(p.year),
    Number(p.month) - 1,
    Number(p.day),
    Number(p.hour),
    Number(p.minute),
    Number(p.second)
  )
  return asUtc - Math.floor(instant / 1000) * 1000
}

/** A wall-clock time in `zone` as the instant it names. A time skipped by a
 * DST switch lands after it; one that happens twice resolves to the later. */
export function zonedToUtc(date: string, time: string, zone: string): Date {
  const [year, month, day] = date.split("-").map(Number)
  const [hour, minute] = time.split(":").map(Number)
  const wall = Date.UTC(year, month - 1, day, hour, minute)
  // Measured twice so a guess on the wrong side of a DST switch corrects itself.
  const first = wall - offsetOf(wall, zone)
  return new Date(wall - offsetOf(first, zone))
}

/** A deadline with its optional start and times, as cards store it. */
export interface ZonedSchedule {
  deadline: string | null
  deadlineTime: string | null
  startDate: string | null
  startTime: string | null
  deadlineTz: string | null
}

/**
 * The schedule as a clock in `zone` reads it. Only times move: a day with no
 * time is a day everywhere.
 */
export function inZone<T extends ZonedSchedule>(
  schedule: T,
  zone: string = localTimeZone()
): T {
  const { deadline, deadlineTime, startTime, deadlineTz: from } = schedule
  if (!deadline || !from || from === zone) return schedule

  const end = deadlineTime
    ? wallClock(zonedToUtc(deadline, deadlineTime, from).getTime(), zone)
    : null
  const startDay = schedule.startDate ?? deadline
  const start = startTime
    ? wallClock(zonedToUtc(startDay, startTime, from).getTime(), zone)
    : null

  const nextDeadline = end?.date ?? deadline
  const nextStart = start?.date ?? schedule.startDate
  return {
    ...schedule,
    deadline: nextDeadline,
    deadlineTime: end?.time ?? null,
    // Back on the deadline day, it's no longer a span.
    startDate: nextStart && nextStart < nextDeadline ? nextStart : null,
    startTime: start?.time ?? null,
    deadlineTz: zone,
  }
}

/** `start - end`, each a day plus its time when it has one. */
export function formatSchedule(
  schedule: ZonedSchedule,
  formatDay: (iso: string) => string
): string {
  const deadline = schedule.deadline
  if (!deadline) return ""
  const end = withTime(formatDay(deadline), schedule.deadlineTime)
  if (!schedule.startDate && !schedule.startTime) return end
  const startDay = formatDay(schedule.startDate ?? deadline)
  return `${withTime(startDay, schedule.startTime)} - ${end}`
}

function withTime(day: string, time: string | null): string {
  return time ? `${day} ${time}` : day
}
