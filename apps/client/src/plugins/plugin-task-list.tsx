import { useEffect, useId, useSyncExternalStore, type ReactNode } from "react"
import type { TaskListItem } from "@doska/markdown"
import {
  getRoot,
  getVersion,
  mountSlot,
  pluginFor,
  renderSlot,
  subscribe,
  unmountSlot,
} from "./plugin-host"
import { renderRemote } from "./render-remote"

export function PluginTaskList({
  items,
  renderList,
}: {
  items: TaskListItem[]
  renderList: (nodes: ReactNode[]) => ReactNode
}) {
  const plugin = useSyncExternalStore(subscribe, () => pluginFor("taskList"))
  const slot = useId()
  const version = useSyncExternalStore(subscribe, () => getVersion(slot))

  // Only the descriptions cross to the plugin; the rendered nodes stay here.
  const descriptions = JSON.stringify(
    items.map(({ key, checked, text }) => ({ key, checked, text }))
  )

  useEffect(() => {
    if (!plugin) return
    mountSlot(slot)
    return () => unmountSlot(plugin, slot)
  }, [plugin, slot])

  useEffect(() => {
    if (!plugin) return
    renderSlot(plugin, slot, "taskList", { items: JSON.parse(descriptions) })
  }, [plugin, slot, descriptions])

  const root = getRoot(slot)
  if (!root || version === 0) return renderList(items.map((item) => item.node))
  return renderRemote(root.children, items, renderList)
}
