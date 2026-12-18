/** A card's deadline plus its optional start and times. `deadline` is the due/end day. */
export interface Schedule {
  deadline: string | null
  /** `HH:MM` */
  deadlineTime: string | null
  startDate: string | null
  /** `HH:MM`, on `startDate`, or on `deadline` when there is none. */
  startTime: string | null
  /** IANA zone both times are in; set iff a time is. */
  deadlineTz: string | null
}

export const SCHEDULE_FIELDS = [
  "deadline",
  "deadlineTime",
  "startDate",
  "startTime",
  "deadlineTz",
] as const satisfies readonly (keyof Schedule)[]

export const NO_SCHEDULE: Schedule = {
  deadline: null,
  deadlineTime: null,
  startDate: null,
  startTime: null,
  deadlineTz: null,
}

const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

/** Drops whatever the rules don't allow, so every write stores a valid schedule. */
export function normalizeSchedule(schedule: Schedule): Schedule {
  const { deadline } = schedule
  if (!deadline) return NO_SCHEDULE

  const startDate = validDate(schedule.startDate)
  const start = startDate && startDate <= deadline ? startDate : null
  let deadlineTime = validTime(schedule.deadlineTime)
  let startTime = validTime(schedule.startTime)

  const sameDay = (start ?? deadline) === deadline
  if (sameDay && startTime && deadlineTime && startTime > deadlineTime)
    startTime = null

  // Nothing to fall back on server-side: a time without a zone is meaningless.
  const zone = validZone(schedule.deadlineTz)
  if (!zone) {
    deadlineTime = null
    startTime = null
  }
  const timed = Boolean(deadlineTime || startTime)

  return {
    deadline,
    deadlineTime,
    startDate: start,
    startTime,
    deadlineTz: timed ? zone : null,
  }
}

function validDate(date: string | null): string | null {
  return date && DATE.test(date) ? date : null
}

function validTime(time: string | null): string | null {
  return time && TIME.test(time) ? time : null
}

function validZone(zone: string | null): string | null {
  if (!zone) return null
  try {
    new Intl.DateTimeFormat("en", { timeZone: zone })
    return zone
  } catch {
    return null
  }
}
