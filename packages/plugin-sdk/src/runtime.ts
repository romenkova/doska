import "./polyfill"
import { createElement, type ComponentType } from "react"
import { createRoot, type Root } from "react-dom/client"
import {
  BatchingRemoteConnection,
  createRemoteElement,
  RemoteRootElement,
} from "@remote-dom/core/elements"
import { callHandle } from "./handles"
import {
  ELEMENTS,
  type CardDates,
  type HostMessage,
  type PluginMessage,
  type SlotName,
  type SlotProps,
  type ViewInfo,
} from "./protocol"

export interface Plugin {
  taskList?: ComponentType<SlotProps["taskList"]>
  boardView?: ViewInfo & { component: ComponentType<SlotProps["boardView"]> }
}

function componentFor(plugin: Plugin, slot: SlotName) {
  if (slot === "boardView") return plugin.boardView?.component
  return plugin[slot]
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
customElements.define(
  ELEMENTS.canvas,
  createRemoteElement({
    properties: { width: { type: Number }, height: { type: Number } },
  })
)
const rect = {
  x: { type: Number },
  y: { type: Number },
  width: { type: Number },
  height: { type: Number },
} as const
customElements.define(
  ELEMENTS.box,
  createRemoteElement({ properties: { ...rect, tone: { type: String } } })
)
customElements.define(
  ELEMENTS.text,
  createRemoteElement({
    properties: { x: { type: Number }, y: { type: Number }, muted: {} },
  })
)
customElements.define(
  ELEMENTS.cardBar,
  createRemoteElement({
    properties: {
      ...rect,
      card: { type: String },
      moveHandle: { type: String },
    },
  })
)

let port: MessagePort | null = null

function send(message: PluginMessage) {
  port?.postMessage(message)
}

/** Writes a card's dates; the host checks them before saving. */
export function updateCard(card: string, dates: CardDates) {
  send({ type: "updateCard", card, dates })
}

export function definePlugin(plugin: Plugin) {
  const roots = new Map<string, Root>()

  // The sandbox iframe sends exactly one message: the port to the host.
  self.addEventListener(
    "message",
    (event: MessageEvent) => {
      port = event.data as MessagePort

      port.onmessage = ({ data }: MessageEvent<HostMessage>) => {
        if (data.type === "call") {
          callHandle(data.handle, data.args)
          return
        }
        if (data.type === "unmount") {
          roots.get(data.id)?.unmount()
          roots.delete(data.id)
          return
        }

        const component = componentFor(plugin, data.slot)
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
          root = createRoot(element, { identifierPrefix: `${id}-` })
          roots.set(id, root)
        }
        root.render(
          createElement(component as ComponentType<object>, data.props)
        )
      }

      const slots = (Object.keys(plugin) as SlotName[]).filter((slot) =>
        componentFor(plugin, slot)
      )
      const view = plugin.boardView
      send({
        type: "ready",
        slots,
        boardView: view && { title: view.title, icon: view.icon },
      })
    },
    { once: true }
  )
}
