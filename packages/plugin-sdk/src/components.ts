import { createElement, type ReactNode } from "react"
import { ELEMENTS } from "./protocol"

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
