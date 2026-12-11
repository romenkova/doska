import { DeadlinePicker } from "@doska/ui-kit"
import { useSchedule } from "../deadline/schedule"

export default function DeadlineCalendar({
  value,
  onSelect,
}: {
  value: string | null
  onSelect: (value: string | null) => void
}) {
  const { schedule, setSchedule } = useSchedule(value, onSelect)

  return (
    // The menu's typeahead would otherwise eat keys typed into the time fields.
    <div onKeyDown={(e) => e.stopPropagation()} className="bg-background">
      <DeadlinePicker value={schedule} onChange={setSchedule} />
    </div>
  )
}
