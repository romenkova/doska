import { Fragment } from "react"
import {
  Box,
  CardBar,
  Canvas,
  definePlugin,
  Text,
  updateCard,
  type BoardCard,
  type SlotProps,
} from "@doska/plugin-sdk"
import { dayOfMonth, fromDay, monthLabel, toDay, weekday } from "./days"

const DAY = 32
const ROW = 32
const HEADER = 44
const PAD_DAYS = 3

function GanttView({ cards, columns, today }: SlotProps["boardView"]) {
  const columnOrder = columns.map((column) => column.id)
  const scheduled = cards
    .filter((card): card is BoardCard & { deadline: string } => !!card.deadline)
    .map((card) => ({
      card,
      start: toDay(card.startDate ?? card.deadline),
      end: toDay(card.deadline),
    }))
    .sort(
      (a, b) =>
        columnOrder.indexOf(a.card.columnId) -
          columnOrder.indexOf(b.card.columnId) || a.start - b.start
    )

  const todayDay = toDay(today)
  const first =
    Math.min(todayDay, ...scheduled.map((entry) => entry.start)) - PAD_DAYS
  const last =
    Math.max(todayDay, ...scheduled.map((entry) => entry.end)) + PAD_DAYS
  const days = Array.from({ length: last - first + 1 }, (_, i) => first + i)
  const height = HEADER + Math.max(scheduled.length, 1) * ROW + 16

  function move(entry: (typeof scheduled)[number], dx: number) {
    const shift = Math.round(dx / DAY)
    if (shift === 0) return
    updateCard(entry.card.id, {
      startDate: entry.card.startDate && fromDay(entry.start + shift),
      deadline: fromDay(entry.end + shift),
    })
  }

  return (
    <Canvas width={days.length * DAY} height={height}>
      {days.map((day, i) => {
        const weekend = weekday(day) === 0 || weekday(day) === 6
        return (
          <Fragment key={day}>
            {weekend && (
              <Box
                tone="subtle"
                x={i * DAY}
                y={HEADER - 4}
                width={DAY}
                height={height - HEADER + 4}
              />
            )}
            {(dayOfMonth(day) === 1 || i === 0) && (
              <Text x={i * DAY + 4} y={2}>
                {monthLabel(day)}
              </Text>
            )}
            <Text x={i * DAY + 8} y={20} muted>
              {String(dayOfMonth(day))}
            </Text>
          </Fragment>
        )
      })}
      <Box
        tone="accent"
        x={(todayDay - first) * DAY + DAY / 2 - 1}
        y={HEADER - 4}
        width={2}
        height={height - HEADER + 4}
      />
      {scheduled.map((entry, row) => (
        <CardBar
          key={entry.card.id}
          card={entry.card.id}
          x={(entry.start - first) * DAY + 2}
          y={HEADER + row * ROW}
          width={(entry.end - entry.start + 1) * DAY - 4}
          height={ROW - 6}
          onMove={(dx) => move(entry, dx)}
        />
      ))}
      {scheduled.length === 0 && (
        <Text x={8} y={HEADER} muted>
          No cards with dates yet
        </Text>
      )}
    </Canvas>
  )
}

definePlugin({
  boardView: { component: GanttView, title: "Gantt", icon: "chart-gantt" },
})
