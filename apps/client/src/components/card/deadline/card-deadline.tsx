import type { Schedule } from "@doska/contract"
import { DeadlineChip, DeadlineInput, cn } from "@doska/ui-kit"
import { downloadIcs } from "./download-ics"
import type { ScheduledCard } from "./schedule"

interface IProps {
  card: ScheduledCard
  onChange?: (schedule: Schedule) => void
  className?: string
  done: boolean
}

/** Card deadline as a color-coded chip. */
export function CardDeadline({ card, onChange, className, done }: IProps) {
  // With no picker an empty deadline has nothing to show, and the bare calendar
  // icon the chip falls back to would read as a button that does nothing.
  if (!onChange)
    return card.deadline ? <DeadlineChip done={done} value={card} /> : null

  return (
    <span onClick={(e) => e.stopPropagation()} className="inline-flex">
      <DeadlineInput
        value={card}
        onChange={onChange}
        onAddToCalendar={() => void downloadIcs(card)}
        className={cn(
          "-m-1.5 cursor-pointer items-center gap-1.5 p-1.5 md:m-0 md:p-0",
          className
        )}
      >
        <DeadlineChip done={done} value={card} />
      </DeadlineInput>
    </span>
  )
}
