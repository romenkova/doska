import { DeadlinePicker } from "./deadline-picker"
import type { DeadlineValue } from "./deadline-value"
import { PopoverContent } from "./popover"

interface IProps {
  value: DeadlineValue
  onChange: (value: DeadlineValue) => void
}

/**
 * The desktop popover content. Lives in its own module so the calendar (and
 * `react-day-picker`/`date-fns`) is only fetched when first opened.
 */
export default function DeadlineInputPanel({ value, onChange }: IProps) {
  return (
    <PopoverContent data-slot="deadline-input-popup">
      <DeadlinePicker value={value} onChange={onChange} />
    </PopoverContent>
  )
}
