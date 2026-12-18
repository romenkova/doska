import { useState } from "react"
import { DragDropContext, type DropResult } from "@hello-pangea/dnd"
import {
  type Board,
  type Dashboard,
  type DashboardView,
  byPosition,
  filterByTags,
  filterByUsers,
  groupCardsByColumn,
  sortCards,
  type Card,
  type CardPatch,
} from "@doska/core"
import { useLandingSlot } from "@/lib/hooks"
import { useArchiveCards } from "../toasts/card-archive/use-archive-cards"
import { useDeck } from "@/providers/deck/deck-context"
import { Column } from "../column/column"
import { AddColumn } from "../column/add-column"
import { DraggableCard } from "../card/draggable-card"
import { BoardEmptyState } from "./board-empty-state"
import { BoardView } from "./board-view"
import { DragStateProvider } from "./drag-state"
import { DeckHeader } from "./deck-header/deck-header"
import { TagFilterPills } from "./deck-header/tag-filter-pills"
import { DeckRowsView } from "./deck-rows-view"
import { PluginBoardView } from "@/plugins/plugin-board-view"
import { SyncIndicator } from "./sync-indicator"
import { useSidebarCardDrop } from "./use-sidebar-card-drop"

interface IProps {
  dashboard: Dashboard
  board: Board
  isLoading: boolean
  onToggleBody: (columnId: string, collapsed: boolean) => void
  onAddCard: (columnId: string) => void
  onAddFromTemplate: (columnId: string, template: Card) => void
  onAddColumn: () => void
  onReorderColumns: (changed: Board["columns"]) => void
  onChangeColumnColor: (columnId: string, color: string) => void
  onChangeColumnDone: (columnId: string, done: boolean) => void
  onRenameColumn: (columnId: string, title: string) => void
  onDeleteColumn: (columnId: string) => void
  onRenameDashboard: (name: string) => void
  onDeleteDashboard: () => void
  onChangeSort: (sort: string[]) => void
  view: DashboardView
  onChangeView: (view: DashboardView) => void
  onDragEnd: (result: DropResult) => void
  onMoveCardToBoard: (move: { id: string; boardId: string }) => void
  onPatchCard: (id: string, patch: CardPatch) => void
}

export function Deck({
  dashboard,
  board,
  isLoading,
  onToggleBody,
  onAddCard,
  onAddFromTemplate,
  onAddColumn,
  onReorderColumns,
  onChangeColumnColor,
  onChangeColumnDone,
  onRenameColumn,
  onDeleteColumn,
  onRenameDashboard,
  onDeleteDashboard,
  onChangeSort,
  view,
  onChangeView,
  onDragEnd,
  onMoveCardToBoard,
  onPatchCard,
}: IProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [blankBoardId, setBlankBoardId] = useState<string | null>(null)
  const sidebarDrop = useSidebarCardDrop(isDragging)

  const { tagFilters = [], userFilters = [] } = useDeck()
  const isFiltered = tagFilters.length > 0 || userFilters.length > 0
  const filteredReason = isFiltered ? "Clear filters to add cards" : undefined
  const { archive } = useArchiveCards()
  const unarchived = board.cards.filter((card) => !card.archived)
  const visible = {
    ...board,
    cards: filterByUsers(filterByTags(unarchived, tagFilters), userFilters),
  }
  const grouped = groupCardsByColumn(visible)
  const orderedColumns = [...board.columns].sort(byPosition)
  const isEmpty =
    !isLoading && orderedColumns.length === 0 && blankBoardId !== dashboard.id
  const sort = dashboard.sort ?? []
  const pluginViewId = view.startsWith("plugin:")
    ? view.slice("plugin:".length)
    : null
  const { hold, release, place } = useLandingSlot(sort.length > 0)

  return (
    <DragStateProvider value={isDragging}>
      <DragDropContext
        onDragStart={() => setIsDragging(true)}
        onDragEnd={(result) => {
          setIsDragging(false)
          const boardId = sidebarDrop.takeDrop()
          if (boardId) {
            onMoveCardToBoard({ id: result.draggableId, boardId })
            return
          }
          hold(result)
          onDragEnd(result)
        }}
      >
        <BoardView
          isLoading={isLoading}
          isDragging={isDragging}
          footer={<SyncIndicator />}
          header={
            <>
              <DeckHeader
                boardId={dashboard.id}
                title={dashboard.title}
                onRename={onRenameDashboard}
                onDelete={onDeleteDashboard}
                columns={orderedColumns}
                archivedCount={board.cards.length - unarchived.length}
                onReorderColumns={onReorderColumns}
                sort={sort}
                onChangeSort={onChangeSort}
                view={view}
                onChangeView={onChangeView}
                onAddCard={() => {
                  if (orderedColumns[0]) onAddCard(orderedColumns[0].id)
                }}
                addCardDisabledReason={
                  orderedColumns.length === 0
                    ? "Add a column first"
                    : filteredReason
                }
              />
              <TagFilterPills cards={board.cards} />
            </>
          }
        >
          {isEmpty && (
            <BoardEmptyState
              boardId={dashboard.id}
              onStartBlank={() => setBlankBoardId(dashboard.id)}
            />
          )}
          {!isEmpty && view === "rows" && (
            <DeckRowsView board={visible} title={dashboard.title} />
          )}
          {!isEmpty && pluginViewId !== null && (
            <PluginBoardView
              pluginId={pluginViewId}
              board={visible}
              onPatchCard={onPatchCard}
            />
          )}
          {!isEmpty && view !== "rows" && pluginViewId === null && (
            <>
              {grouped.map(({ column, cards }) => {
                const ordered = place(sortCards(cards, sort), column.id)
                const showBody = !column.collapsed
                return (
                  <Column
                    key={column.id}
                    id={column.id}
                    title={column.title}
                    color={column.color}
                    showBody={showBody}
                    onToggleBody={() => onToggleBody(column.id, showBody)}
                    onAddCard={() => onAddCard(column.id)}
                    onAddFromTemplate={(template) =>
                      onAddFromTemplate(column.id, template)
                    }
                    addCardDisabledReason={filteredReason}
                    onRename={(title) => onRenameColumn(column.id, title)}
                    onChangeColor={(color) =>
                      onChangeColumnColor(column.id, color)
                    }
                    done={column.done}
                    onChangeDone={(done) => onChangeColumnDone(column.id, done)}
                    onDelete={() => onDeleteColumn(column.id)}
                    onArchiveAll={
                      cards.length === 0
                        ? undefined
                        : () => archive(cards.map((card) => card.id))
                    }
                  >
                    {ordered.map((card, index) => (
                      <DraggableCard
                        key={card.id}
                        card={card}
                        column={column}
                        index={index}
                        showBody={showBody}
                        compact={sidebarDrop.overSidebar}
                        vanishOnDrop={sidebarDrop.landing}
                        onPatch={onPatchCard}
                        onDropSettled={release}
                      />
                    ))}
                  </Column>
                )
              })}
              <AddColumn onAdd={onAddColumn} />
            </>
          )}
        </BoardView>
      </DragDropContext>
    </DragStateProvider>
  )
}
