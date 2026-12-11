import { DeadlineChip, DeadlineInput, cn } from "@doska/ui-kit"
import { downloadIcs } from "./download-ics"
import { useSchedule } from "./schedule"

interface IProps {
  card: { id: string; title: string }
  value: string | null
  onChange?: (value: string | null) => void
  className?: string
  done: boolean
}

/** Card deadline as a color-coded chip. */
export function CardDeadline({
  card,
  value,
  onChange,
  className,
  done,
}: IProps) {
  const { schedule, setSchedule } = useSchedule(value, onChange)

  // With no picker an empty deadline has nothing to show, and the bare calendar
  // icon the chip falls back to would read as a button that does nothing.
  if (!onChange)
    return value ? <DeadlineChip done={done} value={schedule} /> : null

  return (
    <span onClick={(e) => e.stopPropagation()} className="inline-flex">
      <DeadlineInput
        value={schedule}
        onChange={setSchedule}
        onAddToCalendar={() => void downloadIcs(card, schedule)}
        className={cn(
          "-m-1.5 cursor-pointer items-center gap-1.5 p-1.5 md:m-0 md:p-0",
          className
        )}
      >
        <DeadlineChip done={done} value={schedule} />
      </DeadlineInput>
    </span>
  )
}
