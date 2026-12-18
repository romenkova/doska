import type { ReactNode } from "react"
import { NODE_TYPE_ELEMENT, NODE_TYPE_TEXT } from "@remote-dom/core"
import type { RemoteReceiverNode } from "@remote-dom/core/receivers"
import type { Card } from "@doska/core"
import { cn } from "@doska/ui-kit"
import { ELEMENTS } from "@doska/plugin-sdk/protocol"
import { PluginCardBar } from "./plugin-card-bar"

export interface BoardRenderContext {
  cards: Map<string, Card>
  /** Column id to its palette hue; absent for an uncoloured column. */
  hues: Map<string, number>
  onOpen: (card: string) => void
  onMove: (handle: string, dx: number) => void
}

const TONES: Record<string, string> = {
  subtle: "bg-muted/50",
  muted: "bg-muted",
  accent: "bg-primary",
}

/** Draws a plugin's board tree with native pieces; unknown elements are dropped. */
export function renderBoardRemote(
  nodes: readonly RemoteReceiverNode[],
  ctx: BoardRenderContext
): ReactNode[] {
  return nodes.map((node) => {
    if (node.type === NODE_TYPE_TEXT) return node.data
    if (node.type !== NODE_TYPE_ELEMENT) return null
    const props = node.properties
    const rect = {
      left: Number(props.x),
      top: Number(props.y),
      width: Number(props.width),
      height: Number(props.height),
    }

    switch (node.element) {
      case ELEMENTS.canvas:
        return (
          <div
            key={node.id}
            className="relative shrink-0"
            style={{ width: rect.width, height: rect.height }}
          >
            {renderBoardRemote(node.children, ctx)}
          </div>
        )
      case ELEMENTS.box:
        return (
          <div
            key={node.id}
            className={cn("absolute", TONES[String(props.tone)])}
            style={rect}
          />
        )
      case ELEMENTS.text:
        return (
          <span
            key={node.id}
            className={cn(
              "absolute text-xs whitespace-nowrap",
              props.muted === true && "text-muted-foreground"
            )}
            style={{ left: rect.left, top: rect.top }}
          >
            {renderBoardRemote(node.children, ctx)}
          </span>
        )
      case ELEMENTS.cardBar: {
        const card = ctx.cards.get(String(props.card))
        if (!card) return null
        const handle = props.moveHandle
        return (
          <PluginCardBar
            key={node.id}
            title={card.title}
            hue={ctx.hues.get(card.columnId)}
            x={rect.left}
            y={rect.top}
            width={rect.width}
            height={rect.height}
            onOpen={() => ctx.onOpen(card.id)}
            onMove={
              typeof handle === "string"
                ? (dx) => ctx.onMove(handle, dx)
                : undefined
            }
          />
        )
      }
      default:
        return null
    }
  })
}
