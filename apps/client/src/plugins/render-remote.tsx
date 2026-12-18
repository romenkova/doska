import { Fragment, type ReactNode } from "react"
import { NODE_TYPE_ELEMENT, NODE_TYPE_TEXT } from "@remote-dom/core"
import type { RemoteReceiverNode } from "@remote-dom/core/receivers"
import type { TaskListItem } from "@doska/markdown"
import { ELEMENTS } from "@doska/plugin-sdk/protocol"
import { PluginCollapsible } from "./plugin-collapsible"

/** Draws a plugin's tree with native components; unknown elements are dropped. */
export function renderRemote(
  nodes: readonly RemoteReceiverNode[],
  items: TaskListItem[],
  renderList: (nodes: ReactNode[]) => ReactNode
): ReactNode[] {
  return nodes.map((node) => {
    if (node.type === NODE_TYPE_TEXT) return node.data
    if (node.type !== NODE_TYPE_ELEMENT) return null

    switch (node.element) {
      case ELEMENTS.item: {
        const item = items.find((i) => i.key === node.properties.item)
        return <Fragment key={node.id}>{item?.node}</Fragment>
      }
      case ELEMENTS.list:
        return (
          <Fragment key={node.id}>
            {renderList(renderRemote(node.children, items, renderList))}
          </Fragment>
        )
      case ELEMENTS.collapsible:
        return (
          <PluginCollapsible
            key={node.id}
            summary={String(node.properties.summary ?? "")}
          >
            {renderRemote(node.children, items, renderList)}
          </PluginCollapsible>
        )
      default:
        return null
    }
  })
}
