import { DeadlinePicker } from "@doska/ui-kit"
import { downloadIcs } from "../deadline/download-ics"
import { useSchedule } from "../deadline/schedule"

export default function DeadlineCalendar({
  card,
  value,
  onSelect,
}: {
  card: { id: string; title: string }
  value: string | null
  onSelect: (value: string | null) => void
}) {
  const { schedule, setSchedule } = useSchedule(value, onSelect)

  return (
    // The menu's typeahead would otherwise eat keys typed into the time fields.
    <div onKeyDown={(e) => e.stopPropagation()} className="bg-background">
      <DeadlinePicker
        value={schedule}
        onChange={setSchedule}
        onAddToCalendar={() => void downloadIcs(card, schedule)}
      />
    </div>
  )
}
