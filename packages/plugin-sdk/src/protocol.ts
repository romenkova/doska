import type { RemoteMutationRecord } from "@remote-dom/core"

export interface TaskListItem {
  key: string
  checked: boolean
  text: string
}

export interface SlotProps {
  taskList: { items: TaskListItem[] }
}

export type SlotName = keyof SlotProps

export type HostMessage =
  | { type: "render"; id: string; slot: SlotName; props: SlotProps[SlotName] }
  | { type: "unmount"; id: string }

export type PluginMessage =
  | { type: "ready"; slots: SlotName[] }
  | { type: "mutate"; id: string; records: readonly RemoteMutationRecord[] }

/** Element names the host knows how to draw; anything else is dropped. */
export const ELEMENTS = {
  item: "doska-item",
  list: "doska-list",
  collapsible: "doska-collapsible",
} as const
