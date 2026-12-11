import {
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuSub,
  MenuSubTrigger,
} from "@doska/ui-kit"
import { SquareKanban } from "lucide-react"
import { useMoveCardToBoard, useDashboards } from "@doska/core"
import { createElement, useState } from "react"
import { toast } from "react-hot-toast"
import { CardMoveToast } from "@/components/toasts/card-move/card-move-toast"
import { useDeck } from "@/providers/deck/deck-context"
import { MenuSearchInput } from "./menu-search-input"

const TOAST_ID = "card-move"

export function MoveToBoardSub({ cardId }: { cardId: string }) {
  const { id: deckId } = useDeck()
  const { data: boards = [] } = useDashboards()
  const { mutate: moveCardToBoard } = useMoveCardToBoard(deckId)
  const [query, setQuery] = useState("")

  const needle = query.trim().toLowerCase()
  const shown = boards.filter((board) =>
    (board.title ?? "").toLowerCase().includes(needle)
  )

  function moveTo(boardId: string) {
    const board = boards.find((b) => b.id === boardId)
    if (!board || boardId === deckId) return

    moveCardToBoard({ id: cardId, boardId })
    toast.custom(
      (toastInstance) =>
        createElement(CardMoveToast, {
          visible: toastInstance.visible,
          title: board.title,
        }),
      { id: TOAST_ID, duration: 2500 }
    )
  }

  return (
    <MenuSub>
      <MenuSubTrigger>
        <SquareKanban />
        Move to board
      </MenuSubTrigger>
      <MenuContent
        align="start"
        sideOffset={2}
        className="flex max-h-80 w-60 flex-col"
      >
        <MenuSearchInput
          label="Search boards"
          value={query}
          onChange={setQuery}
        />
        <MenuSeparator />
        {shown.length === 0 && (
          <p className="px-3 py-1.5 text-xs text-muted-foreground">
            No matches
          </p>
        )}
        <div className="overflow-y-auto">
          {shown.map((board) => (
            <MenuItem
              key={board.id}
              disabled={board.id === deckId}
              onClick={() => moveTo(board.id)}
              className="data-disabled:pointer-events-none data-disabled:opacity-50"
            >
              <span className="truncate">{board.title}</span>
            </MenuItem>
          ))}
        </div>
      </MenuContent>
    </MenuSub>
  )
}
