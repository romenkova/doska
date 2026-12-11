import { MenuContent, MenuSub, MenuSubTrigger } from "@doska/ui-kit"
import { CalendarDays } from "lucide-react"
import { Suspense, lazy } from "react"
import type { Card, CardPatch } from "@doska/core"

const DeadlineCalendar = lazy(() => import("./deadline-calendar"))

export function DeadlineSub({
  card,
  onPatch,
}: {
  card: Card
  onPatch: (patch: CardPatch) => void
}) {
  return (
    <MenuSub>
      <MenuSubTrigger>
        <CalendarDays />
        Deadline
      </MenuSubTrigger>
      <MenuContent align="start" sideOffset={2}>
        <Suspense fallback={null}>
          <DeadlineCalendar
            card={card}
            onSelect={(schedule) => onPatch(schedule)}
          />
        </Suspense>
      </MenuContent>
    </MenuSub>
  )
}
