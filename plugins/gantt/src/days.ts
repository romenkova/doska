const DAY_MS = 86_400_000

/** `YYYY-MM-DD` to a whole day count, in UTC so no time zone shifts it. */
export function toDay(date: string) {
  const [year, month, day] = date.split("-").map(Number)
  return Date.UTC(year!, month! - 1, day!) / DAY_MS
}

export function fromDay(day: number) {
  return new Date(day * DAY_MS).toISOString().slice(0, 10)
}

export function weekday(day: number) {
  return new Date(day * DAY_MS).getUTCDay()
}

export function dayOfMonth(day: number) {
  return new Date(day * DAY_MS).getUTCDate()
}

export function monthLabel(day: number) {
  return new Date(day * DAY_MS).toLocaleString("en", {
    month: "short",
    timeZone: "UTC",
  })
}
