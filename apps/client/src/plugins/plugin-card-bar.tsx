import { useState, type PointerEvent } from "react"
import { cn } from "@doska/ui-kit"

const CLICK_SLOP = 4

interface IProps {
  title: string
  hue?: number
  x: number
  y: number
  width: number
  height: number
  onOpen: () => void
  /** Absent when the plugin gave the bar no move handler. */
  onMove?: (dx: number) => void
}

/** A plugin-placed card; the drag runs here so the worker never sees pointer moves. */
export function PluginCardBar({
  title,
  hue,
  x,
  y,
  width,
  height,
  onOpen,
  onMove,
}: IProps) {
  const [drag, setDrag] = useState<{ startX: number; dx: number } | null>(null)

  function handlePointerDown(event: PointerEvent) {
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ startX: event.clientX, dx: 0 })
  }

  function handlePointerMove(event: PointerEvent) {
    if (!drag || !onMove) return
    setDrag({ ...drag, dx: event.clientX - drag.startX })
  }

  function handlePointerUp() {
    if (!drag) return
    setDrag(null)
    if (Math.abs(drag.dx) <= CLICK_SLOP) onOpen()
    else onMove?.(drag.dx)
  }

  return (
    <button
      type="button"
      className={cn(
        "absolute truncate rounded-md px-2 text-left text-xs font-medium shadow-xs",
        hue === undefined && "bg-muted",
        onMove ? "cursor-grab touch-none" : "cursor-pointer",
        drag && drag.dx !== 0 && "cursor-grabbing opacity-80"
      )}
      style={{
        left: x,
        top: y,
        width,
        height,
        transform: drag ? `translateX(${drag.dx}px)` : undefined,
        background: hue === undefined ? undefined : `oklch(0.85 0.08 ${hue})`,
        color: hue === undefined ? undefined : `oklch(0.3 0.06 ${hue})`,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => setDrag(null)}
    >
      {title}
    </button>
  )
}
