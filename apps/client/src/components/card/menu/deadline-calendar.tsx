import type { Schedule } from "@doska/contract"
import { DeadlinePicker } from "@doska/ui-kit"
import { downloadIcs } from "../deadline/download-ics"
import type { ScheduledCard } from "../deadline/schedule"

export default function DeadlineCalendar({
  card,
  onSelect,
}: {
  card: ScheduledCard
  onSelect: (schedule: Schedule) => void
}) {
  return (
    // The menu's typeahead would otherwise eat keys typed into the time fields.
    <div
      onKeyDown={(e) => {
        if (e.key !== "Escape") e.stopPropagation()
      }}
      className="bg-background"
    >
      <DeadlinePicker
        value={card}
        onChange={onSelect}
        onAddToCalendar={() => void downloadIcs(card)}
      />
    </div>
  )
}
