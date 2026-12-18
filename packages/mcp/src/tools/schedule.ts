import {
  NO_SCHEDULE,
  SCHEDULE_FIELDS,
  normalizeSchedule,
  type Schedule,
} from "@doska/contract"
import { z } from "zod"

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use an ISO date, e.g. 2026-07-31")
const time = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour HH:MM, e.g. 17:00")

/** The schedule params create_card and update_card share. */
export const scheduleParams = {
  deadline: date
    .nullable()
    .optional()
    .describe(
      "Due date; the upcoming view lists cards by it. null clears the whole schedule"
    ),
  deadlineTime: time
    .optional()
    .describe("Due time on the deadline day, in timeZone"),
  startDate: date.optional().describe("First day, on or before the deadline"),
  startTime: time
    .optional()
    .describe(
      "Start time, on startDate or else on the deadline day, in timeZone"
    ),
  timeZone: z
    .string()
    .optional()
    .describe(
      "IANA zone the times are in, e.g. Europe/Berlin. Required with any time"
    ),
}

type ScheduleInput = {
  [K in keyof typeof scheduleParams]?: z.infer<(typeof scheduleParams)[K]>
}

export function hasSchedule(input: ScheduleInput): boolean {
  return Object.keys(scheduleParams).some(
    (key) => input[key as keyof ScheduleInput] !== undefined
  )
}

/**
 * The schedule the params ask for. They're set together: whatever is omitted
 * is cleared, except `deadline`, which keeps `currentDeadline`.
 */
export function scheduleFrom(
  input: ScheduleInput,
  currentDeadline: string | null
): Schedule {
  const deadline =
    input.deadline === undefined ? currentDeadline : input.deadline
  if (!deadline) return NO_SCHEDULE

  const timed = Boolean(input.deadlineTime || input.startTime)
  if (timed && !input.timeZone)
    throw new Error(
      "A time needs a timeZone (IANA, e.g. Europe/Berlin): there's no zone to assume"
    )

  const requested: Schedule = {
    deadline,
    deadlineTime: input.deadlineTime ?? null,
    startDate: input.startDate ?? null,
    startTime: input.startTime ?? null,
    // A zone with no time has nothing to apply to.
    deadlineTz: timed ? (input.timeZone ?? null) : null,
  }
  const schedule = normalizeSchedule(requested)
  const rejected = SCHEDULE_FIELDS.filter((f) => schedule[f] !== requested[f])
  if (rejected.length > 0)
    throw new Error(
      `Can't set ${rejected.map(paramName).join(", ")}: the start must not ` +
        "be after the deadline, and timeZone must be a valid IANA zone"
    )
  return schedule
}

function paramName(field: keyof Schedule): string {
  return field === "deadlineTz" ? "timeZone" : field
}
