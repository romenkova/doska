import { Calendar } from "lucide-react"
import {
  deadlineRelative,
  deadlineStatus,
  formatDeadline,
  formatDeadlineShort,
  formatSchedule,
  inZone,
  todayIso,
  type DeadlineStatus,
} from "@doska/utils"
import { cn } from "./lib/cn"
import { useDayChanged } from "./lib/use-day-changed"
import { useTimeZone } from "./lib/use-time-zone"
import type { DeadlineValue } from "./deadline-value"

const CHIP_BY_STATUS: Record<DeadlineStatus, string> = {
  overdue: "text-destructive/80",
  soon: "text-amber-600/80 dark:text-amber-400/80",
  upcoming: "text-muted-foreground hover:text-foreground",
}

interface IProps {
  value: DeadlineValue
  className?: string
  done: boolean
}

/**
 * The deadline badge: a calendar icon and a date, colored by how close it is.
 * Soon reads as relative time ("in 3 days"); anything further out shows the date.
 */
export function DeadlineChip({ value, className, done }: IProps) {
  useDayChanged()
  const zone = useTimeZone()
  const shown = inZone(value, zone)
  const { deadline } = shown
  const status = done || !deadline ? "upcoming" : deadlineStatus(deadline)

  return (
    <span
      title={deadline ? titleOf(value, shown) : undefined}
      className={cn(
        "inline-flex items-center gap-1",
        "text-sm font-semibold tabular-nums md:text-xs",
        CHIP_BY_STATUS[status],
        className
      )}
    >
      <Calendar className="size-4 md:size-3.5 shrink-0" />
      <span className="whitespace-nowrap">
        {deadline ? deadlineLabelOf(shown, status) : null}
      </span>
    </span>
  )
}

function deadlineLabelOf(value: DeadlineValue, status: DeadlineStatus): string {
  const deadline = value.deadline!
  // Once started, only the due side matters.
  if (value.startDate && value.startDate > todayIso()) {
    const sameYear = value.startDate.slice(0, 4) === deadline.slice(0, 4)
    const start = sameYear
      ? formatDeadlineShort(value.startDate).slice(0, 5)
      : formatDeadlineShort(value.startDate)
    return `${start} - ${formatDeadlineShort(deadline)}`
  }
  const day =
    status === "soon" || status === "overdue"
      ? deadlineRelative(deadline)
      : formatDeadlineShort(deadline)
  return withTime(day, value.deadlineTime)
}

/** The full schedule, plus how it was set when that was in another zone. */
function titleOf(stored: DeadlineValue, shown: DeadlineValue): string {
  const title = formatSchedule(shown, formatDeadline)
  if (stored.deadlineTz === shown.deadlineTz) return title
  const original = formatSchedule(stored, formatDeadline)
  return `${title} (${original} ${stored.deadlineTz})`
}

function withTime(day: string, time: string | null): string {
  return time ? `${day} ${time}` : day
}
