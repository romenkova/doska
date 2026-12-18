import { useEffect, useId, useSyncExternalStore } from "react"
import { useLocation } from "wouter"
import { byPosition, type Board, type CardPatch } from "@doska/core"
import { COLUMN_COLORS } from "@doska/ui-kit"
import { todayIso } from "@doska/utils"
import { routes } from "@/lib/routes"
import {
  callHandle,
  getRoot,
  getVersion,
  mountSlot,
  pluginById,
  renderSlot,
  setCardWriter,
  subscribe,
  unmountSlot,
} from "./plugin-host"
import { renderBoardRemote } from "./render-board-remote"

interface IProps {
  pluginId: string
  board: Board
  onPatchCard: (id: string, patch: CardPatch) => void
}

export function PluginBoardView({ pluginId, board, onPatchCard }: IProps) {
  const [, navigate] = useLocation()
  const plugin = useSyncExternalStore(subscribe, () => pluginById(pluginId))
  const slot = useId()
  const version = useSyncExternalStore(subscribe, () => getVersion(slot))

  const columns = [...board.columns].sort(byPosition)
  // Only plain fields cross to the plugin, never the whole card.
  const props = JSON.stringify({
    cards: board.cards.map((card) => ({
      id: card.id,
      title: card.title,
      columnId: card.columnId,
      startDate: card.startDate,
      deadline: card.deadline,
    })),
    columns: columns.map(({ id, title, done }) => ({ id, title, done })),
    today: todayIso(),
  })

  useEffect(() => {
    setCardWriter(onPatchCard)
    return () => setCardWriter(null)
  }, [onPatchCard])

  useEffect(() => {
    if (!plugin) return
    mountSlot(slot)
    return () => unmountSlot(plugin, slot)
  }, [plugin, slot])

  useEffect(() => {
    if (!plugin) return
    renderSlot(plugin, slot, "boardView", JSON.parse(props))
  }, [plugin, slot, props])

  if (!plugin)
    return (
      <p className="p-6 text-sm text-muted-foreground">
        The “{pluginId}” plugin isn’t loaded.
      </p>
    )

  const root = getRoot(slot)
  if (!root || version === 0) return null

  const hues = new Map<string, number>()
  for (const column of columns) {
    const color = COLUMN_COLORS.find((c) => c.id === column.color)
    if (color) hues.set(column.id, color.hue)
  }

  return renderBoardRemote(root.children, {
    cards: new Map(board.cards.map((card) => [card.id, card])),
    hues,
    onOpen: (card) => navigate(routes.card.to(card)),
    onMove: (handle, dx) => callHandle(plugin, handle, [dx]),
  })
}
