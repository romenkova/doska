import "./polyfill"
import { createElement, type ComponentType } from "react"
import { createRoot, type Root } from "react-dom/client"
import {
  BatchingRemoteConnection,
  createRemoteElement,
  RemoteRootElement,
} from "@remote-dom/core/elements"
import {
  ELEMENTS,
  type HostMessage,
  type PluginMessage,
  type SlotName,
  type SlotProps,
} from "./protocol"

export type Plugin = {
  [Slot in SlotName]?: ComponentType<SlotProps[Slot]>
}

customElements.define("remote-root", RemoteRootElement)
customElements.define(
  ELEMENTS.item,
  createRemoteElement({ properties: { item: { type: String } } })
)
customElements.define(ELEMENTS.list, createRemoteElement({}))
customElements.define(
  ELEMENTS.collapsible,
  createRemoteElement({ properties: { summary: { type: String } } })
)

export function definePlugin(plugin: Plugin) {
  const roots = new Map<string, Root>()

  // The sandbox iframe sends exactly one message: the port to the host.
  self.addEventListener(
    "message",
    (event: MessageEvent) => {
      const port: MessagePort = event.data
      const send = (message: PluginMessage) => port.postMessage(message)

      port.onmessage = ({ data }: MessageEvent<HostMessage>) => {
        if (data.type === "unmount") {
          roots.get(data.id)?.unmount()
          roots.delete(data.id)
          return
        }

        const component = plugin[data.slot]
        if (!component) return

        let root = roots.get(data.id)
        if (!root) {
          const element = document.createElement(
            "remote-root"
          ) as RemoteRootElement
          const id = data.id
          element.connect(
            new BatchingRemoteConnection({
              mutate: (records) => send({ type: "mutate", id, records }),
              call: () => undefined,
            })
          )
          root = createRoot(element)
          roots.set(id, root)
        }
        root.render(createElement(component, data.props))
      }

      send({ type: "ready", slots: Object.keys(plugin) as SlotName[] })
    },
    { once: true }
  )
}
