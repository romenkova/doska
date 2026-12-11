import { useMutation, useQueryClient } from "@tanstack/react-query"
import * as api from "../../api/operations"
import type { Card } from "../../types"
import { pushUndo } from "../../undo"
import { cardWriteKeys, keys } from "../keys"
import { replaceById, useBoardPatch } from "./board-patch"

export function useCreateCard(deckId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (columnId: string) => api.createCard(columnId),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.board(deckId) }),
  })
}

export function useCreateCardFromTemplate(deckId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({
      columnId,
      template,
    }: {
      columnId: string
      template: Card
    }) =>
      api.createCard(columnId, {
        title: template.title,
        body: template.body,
        priority: template.priority,
        tags: template.tags,
        deadline: template.deadline,
        deadlineTime: template.deadlineTime,
        startDate: template.startDate,
        startTime: template.startTime,
        deadlineTz: template.deadlineTz,
      }),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.board(deckId) }),
  })
}

export function useDuplicateCard() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.duplicateCard(id),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.boards })
      qc.invalidateQueries({ queryKey: keys.digest })
    },
  })
}

export function useSetCardTemplate(id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (template: boolean) => api.setCardTemplate(id, template),
    onSettled: () => {
      for (const key of cardWriteKeys(id))
        qc.invalidateQueries({ queryKey: key })
    },
  })
}

export function useSetCardsArchived() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ ids, archived }: { ids: string[]; archived: boolean }) =>
      api.setCardsArchived(ids, archived),
    onSettled: (_data, _error, { ids }) => {
      for (const key of ids.flatMap(cardWriteKeys))
        void qc.invalidateQueries({ queryKey: key })
    },
  })
}

export function useDeleteCard(deckId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.deleteCard(deckId, id),
    onSuccess: (_data, id) => pushUndo("cards", id),
    onSettled: (_data, _error, id) => {
      qc.invalidateQueries({ queryKey: keys.board(deckId) })
      qc.invalidateQueries({ queryKey: keys.card(id) })
      qc.invalidateQueries({ queryKey: keys.digest })
      qc.invalidateQueries({ queryKey: keys.trash })
    },
  })
}

export function useDiscardBlankCard(deckId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.discardIfBlank(deckId, id),
    onSettled: (_data, _error, id) => {
      void qc.invalidateQueries({ queryKey: keys.board(deckId) })
      void qc.invalidateQueries({ queryKey: keys.card(id) })
      void qc.invalidateQueries({ queryKey: keys.digest })
      void qc.invalidateQueries({ queryKey: keys.trash })
    },
  })
}

export type CardPatch = Partial<
  Pick<
    Card,
    | "title"
    | "body"
    | "deadline"
    | "deadlineTime"
    | "startDate"
    | "startTime"
    | "deadlineTz"
    | "priority"
    | "tags"
    | "users"
    | "attachments"
    | "bodyConflict"
  >
>

function useCardWrite<V>(
  mutationFn: (vars: V) => Promise<unknown>,
  idOf: (vars: V) => string
) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn,
    onSettled: (_data, _err, vars) => {
      for (const key of cardWriteKeys(idOf(vars)))
        qc.invalidateQueries({ queryKey: key })
    },
  })
}

export function useUpdateCard(id: string) {
  return useCardWrite(
    (patch: CardPatch) => api.updateCard(id, patch),
    () => id
  )
}

/**
 * {@link useUpdateCard} with the card id in the variables rather than bound at
 * hook time, for callers whose target can change while a write is queued — the
 * card panel debounces its writes, so the id has to travel with the patch.
 */
export function useSaveCard() {
  return useCardWrite(
    ({ id, patch }: { id: string; patch: CardPatch }) =>
      api.updateCard(id, patch),
    ({ id }) => id
  )
}

/**
 * Moves one card to the top of a column, for callers outside a board. Every
 * board's cache is refreshed because the digest holds no deck id of its own.
 */
export function useMoveCardToColumn() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, columnId }: { id: string; columnId: string }) =>
      api.moveCardToColumn(id, columnId),
    onSettled: (_data, _err, { id }) => {
      for (const key of cardWriteKeys(id))
        qc.invalidateQueries({ queryKey: key })
      qc.invalidateQueries({ queryKey: keys.cardCol(id) })
      qc.invalidateQueries({ queryKey: keys.trash })
    },
  })
}

/**
 * Persists a reordered board (computed by the drag handler). The cache is
 * written up front not for latency (the write is instant) but for timing:
 * @hello-pangea/dnd needs the new order committed within the drop event.
 *
 * A move can land the card in another column, changing its digest tag — and the
 * open card panel reads its column off the per-card query, so those refresh too
 * or the panel's column picker keeps showing the old column.
 */
export function useMoveCard(deckId: string) {
  return useBoardPatch(
    deckId,
    (changed: Card[]) => api.moveCard(deckId, changed),
    {
      apply: (board, changed) => ({
        ...board,
        cards: replaceById(board.cards, changed),
      }),
      flush: true,
      also: (changed) => [
        keys.digest,
        ...changed.map((card) => keys.card(card.id)),
      ],
    }
  )
}

/** Moves a card off the open board onto another one */
export function useMoveCardToBoard(deckId: string) {
  return useBoardPatch(
    deckId,
    ({ id, boardId }: { id: string; boardId: string }) =>
      api.moveCardToBoard(id, boardId),
    {
      apply: (board, { id }) => ({
        ...board,
        cards: board.cards.filter((card) => card.id !== id),
      }),
      flush: true,
      also: ({ id, boardId }) => [
        ...cardWriteKeys(id),
        keys.cardCol(id),
        keys.cardDeck(id),
        keys.board(boardId),
        keys.trash,
      ],
    }
  )
}
