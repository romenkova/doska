import { useState } from "react"
import { format, isValid, parse } from "date-fns"
import { CalendarPlus } from "lucide-react"
import type { DateRange } from "react-day-picker"
import { normalizeSchedule } from "@doska/contract"
import { addDays, inZone, todayIso } from "@doska/utils"
import { Calendar } from "./calendar"
import { Checkbox } from "./checkbox"
import { NO_DEADLINE, type DeadlineValue } from "./deadline-value"
import { cn } from "./lib/cn"
import { useTimeZone } from "./lib/use-time-zone"
import { TimeInput } from "./time-input"

const ISO = "yyyy-MM-dd"

const PRESET =
  "rounded-md px-2 py-1 outline-none hover:bg-muted focus-visible:bg-muted"

function isoToDate(value: string | null) {
  if (!value) return undefined
  const date = parse(value, ISO, new Date())
  return isValid(date) ? date : undefined
}

function dateToIso(date: Date | undefined) {
  return date ? format(date, ISO) : null
}

interface IProps {
  value: DeadlineValue
  onChange: (value: DeadlineValue) => void
  onAddToCalendar?: () => void
}

/**
 * The deadline editor: a calendar with optional start date and times. Edits
 * happen in the user's zone, so what it hands back is in that zone too.
 */
export function DeadlinePicker({
  value: stored,
  onChange: save,
  onAddToCalendar,
}: IProps) {
  const zone = useTimeZone()
  const [value, setValue] = useState(() => inZone(stored, zone))
  function onChange(next: DeadlineValue) {
    const timed = Boolean(next.deadlineTime || next.startTime)
    const schedule = normalizeSchedule({
      deadline: next.deadline,
      deadlineTime: next.deadlineTime,
      startDate: next.startDate,
      startTime: next.startTime,
      deadlineTz: timed ? zone : null,
    })
    setValue(schedule)
    save(schedule)
  }
  // Local, so a box ticked before anything is filled in stays ticked.
  const [isRange, setIsRange] = useState(value.startDate !== null)
  const [isTimed, setIsTimed] = useState(
    value.deadlineTime !== null || value.startTime !== null
  )
  const from = isoToDate(value.startDate ?? value.deadline)
  const [month, setMonth] = useState(from ?? new Date())
  const today = todayIso()
  const presets = [
    { label: "Today", iso: today },
    { label: "In 1d", iso: addDays(today, 1) },
    { label: "In 7d", iso: addDays(today, 7) },
  ]

  function pickPreset(iso: string) {
    onChange({ ...value, deadline: iso })
    setMonth(isoToDate(iso) ?? month)
  }

  function clear() {
    setIsRange(false)
    setIsTimed(false)
    onChange(NO_DEADLINE)
  }

  function pickDay(day: Date | undefined) {
    onChange({ ...value, deadline: dateToIso(day) })
  }

  function toggleRange(on: boolean) {
    setIsRange(on)
    if (!on) onChange({ ...value, startDate: null })
  }

  function toggleTime(on: boolean) {
    setIsTimed(on)
    if (on)
      onChange({
        ...value,
        deadlineTime: value.deadlineTime ?? "18:00",
        startTime: value.startTime ?? "09:00",
      })
    else onChange({ ...value, deadlineTime: null, startTime: null })
  }

  const calendarProps = {
    className: "mx-auto",
    fixedWeeks: true,
    month,
    onMonthChange: setMonth,
    autoFocus: true,
  }

  const timeFields = [
    { key: "startTime" as const, label: "Start time" },
    { key: "deadlineTime" as const, label: "Due time" },
  ]

  function pickRange(range: DateRange | undefined) {
    const start = dateToIso(range?.from)
    const end = dateToIso(range?.to) ?? start
    // A one-day range is a plain due date.
    onChange({
      ...value,
      startDate: start === end ? null : start,
      deadline: end,
    })
  }

  return (
    <>
      <div className="flex items-center gap-1 border-b p-1 text-xs">
        {presets.map((preset) => (
          <button
            key={preset.iso}
            type="button"
            onClick={() => pickPreset(preset.iso)}
            className={cn(
              PRESET,
              preset.iso === value.deadline && "bg-primary/10 text-primary"
            )}
          >
            {preset.label}
          </button>
        ))}
        <button
          type="button"
          onClick={clear}
          className={cn(PRESET, "ml-auto text-muted-foreground")}
        >
          Clear
        </button>
      </div>
      {isRange ? (
        <Calendar
          {...calendarProps}
          mode="range"
          selected={{ from, to: isoToDate(value.deadline) }}
          onSelect={pickRange}
        />
      ) : (
        <Calendar
          {...calendarProps}
          mode="single"
          selected={isoToDate(value.deadline)}
          onSelect={pickDay}
        />
      )}
      <div className="flex items-center gap-4 border-t px-3 py-1.5 text-xs text-muted-foreground">
        <label className="flex items-center gap-1.5 hover:text-foreground">
          <Checkbox checked={isRange} onCheckedChange={toggleRange} />
          Start date
        </label>
        <label className="flex items-center gap-1.5 hover:text-foreground">
          <Checkbox
            checked={isTimed}
            disabled={!value.deadline}
            onCheckedChange={toggleTime}
          />
          Time
        </label>
      </div>
      {/* Inputs have a wide intrinsic size; don't let them widen the popup past the calendar. */}
      {isTimed && value.deadline && (
        <div className="grid grid-cols-2 gap-2 border-t p-2 text-sm contain-inline-size">
          {timeFields.map((field) => (
            <label key={field.key} className="flex flex-col gap-1">
              <span className="px-1 text-xs text-muted-foreground">
                {field.label}
              </span>
              <TimeInput
                value={value[field.key]}
                onChange={(time) => onChange({ ...value, [field.key]: time })}
              />
            </label>
          ))}
        </div>
      )}
      {isTimed && value.deadline && (
        <p className="px-3 pb-1.5 text-xs text-muted-foreground">{zone}</p>
      )}
      {value.deadline && (
        <button
          type="button"
          onClick={onAddToCalendar}
          className="flex w-full items-center gap-1.5 border-t px-3 py-1.5 text-xs text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground"
        >
          <CalendarPlus className="size-3.5" />
          Add to calendar
        </button>
      )}
    </>
  )
}
