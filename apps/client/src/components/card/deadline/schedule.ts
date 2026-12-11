import { useState } from "react"
import { NO_DEADLINE, localTimeZone, type DeadlineValue } from "@doska/ui-kit"

/** Drops whatever the rules don't allow, so any write leaves a valid schedule. */
export function normalizeSchedule(schedule: DeadlineValue): DeadlineValue {
  const { deadline } = schedule
  if (!deadline) return NO_DEADLINE

  const startDate =
    schedule.startDate && schedule.startDate <= deadline
      ? schedule.startDate
      : null
  const deadlineTime = schedule.deadlineTime
  let startTime = schedule.startTime
  const sameDay = (startDate ?? deadline) === deadline
  if (sameDay && startTime && deadlineTime && startTime > deadlineTime)
    startTime = null

  const timed = Boolean(deadlineTime || startTime)
  return {
    deadline,
    deadlineTime,
    startDate,
    startTime,
    deadlineTz: timed ? (schedule.deadlineTz ?? localTimeZone()) : null,
  }
}

// TODO(#179): start and times live only here until the card stores them.
export function useSchedule(
  deadline: string | null,
  onDeadlineChange?: (deadline: string | null) => void
) {
  const [extras, setExtras] = useState(NO_DEADLINE)
  const schedule = normalizeSchedule({ ...extras, deadline })

  function setSchedule(next: DeadlineValue) {
    const normalized = normalizeSchedule(next)
    setExtras(normalized)
    if (normalized.deadline !== deadline)
      onDeadlineChange?.(normalized.deadline)
  }

  return { schedule, setSchedule }
}
