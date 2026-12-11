import * as React from "react"
import { cn } from "./lib/cn"
import { useIsMobile } from "./lib/use-mobile"
import type { DeadlineValue } from "./deadline-value"
import { Popover, PopoverTrigger } from "./popover"
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./sheet"

const DeadlineInputPanel = React.lazy(() => import("./deadline-input-panel"))
const DeadlinePicker = React.lazy(() =>
  import("./deadline-picker").then((m) => ({ default: m.DeadlinePicker }))
)

interface DeadlineInputProps {
  value: DeadlineValue
  /** Gets the edited value as is; keeping it consistent is the caller's job. */
  onChange: (value: DeadlineValue) => void
  onAddToCalendar?: () => void
  /** The clickable element: opens a popover on desktop, a bottom sheet on mobile. */
  children: React.ReactNode
  className?: string
}

/**
 * The deadline picker in a popover on large screens and a bottom sheet on small
 * ones. The calendar is loaded lazily, on first open.
 */
function DeadlineInput({
  value,
  onChange,
  onAddToCalendar,
  children,
  className,
}: DeadlineInputProps) {
  const isMobile = useIsMobile()
  const [open, setOpen] = React.useState(false)

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger className={cn("inline-flex", className)}>
          {children}
        </SheetTrigger>
        <SheetContent side="bottom" className="gap-0 bg-background">
          <SheetTitle className="sr-only">Deadline</SheetTitle>
          {open && (
            <React.Suspense fallback={null}>
              <DeadlinePicker
                value={value}
                onChange={onChange}
                onAddToCalendar={onAddToCalendar}
              />
            </React.Suspense>
          )}
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={cn("inline-flex", className)}>
        {children}
      </PopoverTrigger>
      {open && (
        <React.Suspense fallback={null}>
          <DeadlineInputPanel
            value={value}
            onChange={onChange}
            onAddToCalendar={onAddToCalendar}
          />
        </React.Suspense>
      )}
    </Popover>
  )
}

export { DeadlineInput }
