import { createElement, type ReactNode } from "react"
import { useHandle } from "./handles"
import { ELEMENTS, type Tone } from "./protocol"

/** Places the host's own rendering of the item with this key. */
export function Item({ item }: { item: string }) {
  return createElement(ELEMENTS.item, { item })
}

/** A list in the host's list style. */
export function List({ children }: { children?: ReactNode }) {
  return createElement(ELEMENTS.list, null, children)
}

/** Closed by default; the host owns open and close. */
export function Collapsible({
  summary,
  children,
}: {
  summary: string
  children?: ReactNode
}) {
  return createElement(ELEMENTS.collapsible, { summary }, children)
}

/** A scrollable area; children are placed in pixels from its top left. */
export function Canvas({
  width,
  height,
  children,
}: {
  width: number
  height: number
  children?: ReactNode
}) {
  return createElement(ELEMENTS.canvas, { width, height }, children)
}

interface Rect {
  x: number
  y: number
  width: number
  height: number
}

export function Box({ tone, ...rect }: Rect & { tone: Tone }) {
  return createElement(ELEMENTS.box, { ...rect, tone })
}

export function Text({
  x,
  y,
  muted,
  children,
}: {
  x: number
  y: number
  muted?: boolean
  children: string
}) {
  return createElement(ELEMENTS.text, { x, y, muted: muted === true }, children)
}

/**
 * A card drawn by the host: title, column colour, click to open. Dragging it
 * sideways calls `onMove` with the distance in pixels.
 */
export function CardBar({
  card,
  onMove,
  ...rect
}: Rect & { card: string; onMove?: (dx: number) => void }) {
  const handle = useHandle(onMove)
  return createElement(ELEMENTS.cardBar, { ...rect, card, moveHandle: handle })
}
