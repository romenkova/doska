import type { RemoteMutationRecord } from "@remote-dom/core"

export interface TaskListItem {
  key: string
  checked: boolean
  text: string
}

export interface BoardCard {
  id: string
  title: string
  columnId: string
  /** `YYYY-MM-DD`; `startDate` is only ever set alongside `deadline`. */
  startDate: string | null
  deadline: string | null
}

export interface BoardColumn {
  id: string
  title: string
  done: boolean
}

export interface SlotProps {
  taskList: { items: TaskListItem[] }
  boardView: {
    cards: BoardCard[]
    columns: BoardColumn[]
    /** The host's local date, `YYYY-MM-DD`. */
    today: string
  }
}

export type SlotName = keyof SlotProps

/** The only card fields a plugin may write. */
export interface CardDates {
  startDate: string | null
  deadline: string
}

export type HostMessage =
  | { type: "render"; id: string; slot: SlotName; props: SlotProps[SlotName] }
  | { type: "unmount"; id: string }
  | { type: "call"; handle: string; args: unknown[] }

/** How a board view is offered in the view menu. */
export interface ViewInfo {
  title: string
  /** A name from the host's icon set; unknown names get a generic icon. */
  icon?: string
}

export type PluginMessage =
  | { type: "ready"; slots: SlotName[]; boardView?: ViewInfo }
  | { type: "mutate"; id: string; records: readonly RemoteMutationRecord[] }
  | { type: "updateCard"; card: string; dates: CardDates }

/** Element names the host knows how to draw; anything else is dropped. */
export const ELEMENTS = {
  item: "doska-item",
  list: "doska-list",
  collapsible: "doska-collapsible",
  canvas: "doska-canvas",
  box: "doska-box",
  text: "doska-text",
  cardBar: "doska-card-bar",
} as const

/** Box tones, so plugin colours stay inside the app's palette. */
export type Tone = "muted" | "subtle" | "accent"

/** Bumped when a protocol change would break plugins built against the old one. */
export const SDK_VERSION = 1

export type Permission = "updateCard"

/** `doska-plugin.json`, published next to the bundle. */
export interface PluginManifest {
  id: string
  name: string
  version: string
  sdk: number
  /** The bundle, relative to the manifest's URL. */
  main: string
  permissions: Permission[]
}
