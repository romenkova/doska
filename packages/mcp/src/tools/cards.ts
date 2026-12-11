import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import {
  CARD_GROUPS,
  NO_SCHEDULE,
  SCHEDULE_FIELDS,
  type Card,
  type CardGroup,
} from "@doska/contract"
import { taskProgress, toggleTaskByIndex } from "@doska/markdown/core"
import { PRIORITIES } from "@doska/tokens"
import { z } from "zod"
import {
  type Board,
  doneColumn,
  newId,
  openColumn,
  positionAt,
  positionNextTo,
  tombstoneCard,
  touchCard,
} from "../board"
import { reply } from "./reply"
import { hasSchedule, scheduleFrom, scheduleParams } from "./schedule"
import { shapeCard } from "./shape"
import { pluralize } from "@doska/utils"

export const PRIORITY_IDS = PRIORITIES.map((p) => p.id) as [string, ...string[]]

const priority = z
  .enum(PRIORITY_IDS)
  .nullable()
  .describe("How important the card is; null or omitted for none")

const tags = z
  .array(z.string())
  .describe(
    "The card's tags, without the #. Replaces the card's list; " +
      "#tags written in the body are only filter links and stay"
  )

const users = z
  .array(z.string())
  .describe(
    "Who the card is assigned to, as user ids from get_board's members. " +
      "Replaces the card's list; [] unassigns everyone"
  )

const cardId = z
  .string()
  .describe(
    "The card's own id, from get_board or search_cards. " +
      "A card's [[12]] reference number is not one."
  )

const place = z
  .enum(["top", "bottom"])
  .describe("Which end of the column the card lands on")

export function registerCardTools(server: McpServer, board: Board): void {
  server.registerTool(
    "create_card",
    {
      title: "Create card",
      description:
        "Add a card to a column. The body is Markdown in the board's " +
        "dialect — task lists, [[12]] card links, " +
        "==highlight==, and a -cut- line ending the board preview.",
      inputSchema: {
        boardId: z.string(),
        columnId: z.string(),
        title: z.string(),
        body: z.string().optional(),
        ...scheduleParams,
        priority: priority.optional(),
        tags: tags.optional(),
        users: users.optional(),
        place: place.default("top"),
      },
    },
    async ({
      boardId,
      columnId,
      title,
      body,
      priority,
      tags,
      users,
      place,
      ...input
    }) => {
      const schedule = hasSchedule(input)
        ? scheduleFrom(input, null)
        : NO_SCHEDULE
      const { cards } = await board.board(boardId)
      await board.column(boardId, columnId) // Reject an unknown column before writing.
      const assigned = users ? await board.assignable(boardId, users) : []

      const now = board.now()
      const card: Card = touchCard(
        {
          id: newId("card"),
          title,
          body: body ?? "",
          position: positionAt(
            cards.filter((c) => c.columnId === columnId),
            place
          ),
          columnId,
          number: null,
          ...schedule,
          priority: priority ?? "",
          tags: tags ?? [],
          users: assigned,
          attachments: [],
          template: false,
          archived: false,
          updatedAt: now,
          deletedAt: null,
          stamps: {},
          bodyConflict: null,
        },
        CARD_GROUPS,
        now
      )
      await board.pushBoard(boardId, [{ store: "cards", record: card }])

      // The server stamps the number on write; re-read to surface the id.
      return reply(shapeCard(await board.card(boardId, card.id)))
    }
  )

  server.registerTool(
    "update_card",
    {
      title: "Update card",
      description:
        "Edit a card's title, body, deadline, priority, tags, or assignees. " +
        "Omitted fields " +
        "are left alone; pass a null deadline or priority to clear it. " +
        "Schedule fields (deadline, deadlineTime, startDate, startTime, " +
        "timeZone) are set together: passing any clears the ones omitted, " +
        "except deadline, which keeps its date. " +
        "`append` adds to the end " +
        "of the body instead of replacing it, which is the safe way to add " +
        "a note to a card you haven't read.",
      inputSchema: {
        boardId: z.string(),
        cardId,
        title: z.string().optional(),
        body: z.string().optional(),
        append: z
          .string()
          .optional()
          .describe(
            "Markdown appended as a new block. Ignored if `body` is set"
          ),
        ...scheduleParams,
        priority: priority.optional(),
        tags: tags.optional(),
        users: users.optional(),
      },
    },
    async ({
      boardId,
      cardId,
      title,
      body,
      append,
      priority,
      tags,
      users,
      ...input
    }) => {
      const existing = await board.card(boardId, cardId)
      const schedule = hasSchedule(input)
        ? scheduleFrom(input, existing.deadline)
        : existing
      const assigned = users && (await board.assignable(boardId, users))

      let nextBody = body ?? existing.body
      if (body === undefined && append)
        nextBody = existing.body
          ? `${existing.body.trimEnd()}\n\n${append}`
          : append

      const next: Card = {
        ...existing,
        title: title ?? existing.title,
        body: nextBody,
        deadline: schedule.deadline,
        deadlineTime: schedule.deadlineTime,
        startDate: schedule.startDate,
        startTime: schedule.startTime,
        deadlineTz: schedule.deadlineTz,
        priority: priority === undefined ? existing.priority : (priority ?? ""),
        tags: tags ?? existing.tags,
        users: assigned ?? existing.users,
      }
      const groups: CardGroup[] = []
      if (next.title !== existing.title) groups.push("title")
      if (next.body !== existing.body) groups.push("body")
      if (SCHEDULE_FIELDS.some((f) => next[f] !== existing[f]))
        groups.push("deadline")
      if (next.priority !== existing.priority) groups.push("priority")
      if (tags !== undefined) groups.push("tags")
      if (assigned !== undefined) groups.push("users")
      if (groups.length === 0) return reply(shapeCard(existing))

      const card = touchCard(next, groups, board.now())
      await board.pushBoard(boardId, [
        {
          store: "cards",
          record: card,
          baseBody: groups.includes("body") ? existing.body : undefined,
        },
      ])
      return reply(shapeCard(card))
    }
  )

  server.registerTool(
    "move_card",
    {
      title: "Move card",
      description:
        "Move a card to another column, or reorder it within its own. To " +
        "mark work finished use set_card_done instead — it knows which " +
        "column the board treats as done.",
      inputSchema: {
        boardId: z.string(),
        cardId,
        columnId: z
          .string()
          .optional()
          .describe("Target column. Defaults to the one the card is in"),
        place: place.default("top"),
        anchorCardId: cardId
          .optional()
          .describe(
            "Sit directly above this card instead of at an end of the column"
          ),
      },
    },
    async ({ boardId, cardId, columnId, place, anchorCardId }) => {
      const existing = await board.card(boardId, cardId)
      const target = columnId ?? existing.columnId
      if (columnId) await board.column(boardId, columnId)

      const card = touchCard(
        {
          ...existing,
          columnId: target,
          position: await positionInColumn(board, boardId, {
            columnId: target,
            movingId: existing.id,
            place,
            anchorId: anchorCardId,
          }),
        },
        ["place"],
        board.now()
      )
      await board.pushBoard(boardId, [{ store: "cards", record: card }])
      return reply(shapeCard(card))
    }
  )

  server.registerTool(
    "set_card_done",
    {
      title: "Mark card done",
      description:
        "Move a card into the board's leftmost done column or back out of it — " +
        "what ticking a card off means on this board. Fails if no column " +
        "is marked done; set one with update_column.",
      inputSchema: {
        boardId: z.string(),
        cardId,
        done: z.boolean().default(true),
      },
    },
    async ({ boardId, cardId, done }) => {
      const { columns, cards } = await board.board(boardId)
      const existing = await board.card(boardId, cardId)

      // Un-marking sends the card to the leftmost unfinished column, the same
      // destination the app's upcoming view uses.
      const target = done ? doneColumn(columns) : openColumn(columns)
      if (!target)
        throw new Error(
          done
            ? `Board ${boardId} has no done column. Mark one with update_column.`
            : `Board ${boardId} has no column outside done to move this back to.`
        )
      if (existing.columnId === target.id)
        return reply({ ...shapeCard(existing), column: target.title })

      const card = touchCard(
        {
          ...existing,
          columnId: target.id,
          position: positionAt(
            cards.filter((c) => c.columnId === target.id),
            "top"
          ),
        },
        ["place"],
        board.now()
      )
      await board.pushBoard(boardId, [{ store: "cards", record: card }])
      return reply({ ...shapeCard(card), column: target.title })
    }
  )

  server.registerTool(
    "set_card_archived",
    {
      title: "Archive card",
      description:
        "Archive a card or restore it. An archived card leaves the board " +
        "but stays in its archived list, column and all, so restoring puts " +
        "it back where it was. Prefer this to delete_card for finished work " +
        "worth keeping.",
      inputSchema: {
        boardId: z.string(),
        cardId,
        archived: z.boolean().default(true),
      },
    },
    async ({ boardId, cardId, archived }) => {
      const existing = await board.card(boardId, cardId)
      if (Boolean(existing.archived) === archived)
        return reply(shapeCard(existing))

      const card = touchCard(
        { ...existing, archived },
        ["archived"],
        board.now()
      )
      await board.pushBoard(boardId, [{ store: "cards", record: card }])
      return reply(shapeCard(card))
    }
  )

  server.registerTool(
    "check_task",
    {
      title: "Check task",
      description:
        "Tick or untick one task-list checkbox in a card's body, by its " +
        "0-based position in document order — the order get_card lists " +
        "them in. Use this rather than rewriting the body, so nothing else " +
        "on the card is disturbed.",
      inputSchema: {
        boardId: z.string(),
        cardId,
        index: z.number().int().min(0),
        checked: z.boolean().default(true),
      },
    },
    async ({ boardId, cardId, index, checked }) => {
      const existing = await board.card(boardId, cardId)
      const before = taskProgress(existing.body)
      if (index >= before.total)
        throw new Error(
          `Card ${cardId} has ${pluralize(before.total, "task")}, so there is no task ${index}`
        )

      // The helper only toggles, so check where a toggle would land: if it
      // wouldn't reach the requested state, the box is already there.
      const toggled = toggleTaskByIndex(existing.body, index)
      const toggledTo = taskProgress(toggled).done > before.done
      if (toggledTo !== checked) return reply(shapeCard(existing))

      const card = touchCard(
        { ...existing, body: toggled },
        ["body"],
        board.now()
      )
      await board.pushBoard(boardId, [
        { store: "cards", record: card, baseBody: existing.body },
      ])
      return reply(shapeCard(card))
    }
  )

  server.registerTool(
    "delete_card",
    {
      title: "Delete card",
      description:
        "Delete a card. This syncs to every device and cannot be undone.",
      inputSchema: { boardId: z.string(), cardId },
    },
    async ({ boardId, cardId }) => {
      const card = tombstoneCard(await board.card(boardId, cardId), board.now())
      await board.pushBoard(boardId, [{ store: "cards", record: card }])
      return reply({ deleted: card.id })
    }
  )
}

/** Where a card lands in a column: next to an anchor card if one is named, else
 * at the requested end. The moving card is never its own neighbour. */
async function positionInColumn(
  board: Board,
  boardId: string,
  opts: {
    columnId: string
    movingId: string
    place: "top" | "bottom"
    anchorId?: string
  }
): Promise<string> {
  const { cards } = await board.board(boardId)
  const siblings = cards.filter(
    (c) => c.columnId === opts.columnId && c.id !== opts.movingId
  )
  if (!opts.anchorId) return positionAt(siblings, opts.place)

  const anchor = await board.card(boardId, opts.anchorId)
  if (anchor.columnId !== opts.columnId)
    throw new Error(`Card ${opts.anchorId} is not in the target column`)
  return positionNextTo(siblings, anchor.id, "before")
}
