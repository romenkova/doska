import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import {
  NO_SCHEDULE,
  type Card,
  type Change,
  type Column,
  type Member,
} from "@doska/contract"
import { describe, expect, it } from "vitest"
import { createBoard } from "../src/board"
import type { BoardStore } from "../src/store"
import { registerCardTools } from "../src/tools/cards"

/** Every record the server holds was last written at t=10; the tools write at t=20. */
const synced = 10
const now = 20

const column: Column = {
  id: "col-1",
  title: "Todo",
  position: "a0",
  dashboardId: "board-1",
  collapsed: false,
  color: "",
  done: false,
  updatedAt: synced,
  deletedAt: null,
  stamps: {},
}

const card: Card = {
  id: "card-1",
  title: "Card",
  body: "first line\n\n- [ ] task",
  position: "a0",
  columnId: "col-1",
  number: 1,
  ...NO_SCHEDULE,
  priority: "",
  tags: [],
  users: [],
  attachments: [],
  template: false,
  archived: false,
  updatedAt: synced,
  deletedAt: null,
  stamps: {},
  bodyConflict: null,
}

const member: Member = {
  userId: "user-1",
  username: "rita",
  image: null,
  role: "owner",
}

class MemoryStore implements BoardStore {
  pushed: Change[] = []
  readonly start: Card
  constructor(start: Card) {
    this.start = start
  }
  now = () => now
  readDashboards = () => Promise.resolve([])
  readSidebar = () =>
    Promise.resolve({
      id: "layout" as const,
      items: [],
      updatedAt: 0,
      deletedAt: null,
    })
  readBoard = () =>
    Promise.resolve<Change[]>([
      { store: "columns", record: column },
      { store: "cards", record: this.start },
      ...this.pushed,
    ])
  pushDashboards = () => Promise.resolve()
  readMembers = () => Promise.resolve([member])
  pushBoard = (_boardId: string, changes: Change[]) => {
    this.pushed.push(...changes)
    return Promise.resolve()
  }
}

type Handler = (args: Record<string, unknown>) => Promise<unknown>

/** The card tools registered on a stand-in server, callable by name. */
function cardTools(start: Card = card) {
  const store = new MemoryStore(start)
  const handlers = new Map<string, Handler>()
  const server = {
    registerTool: (name: string, _config: unknown, handler: Handler) =>
      handlers.set(name, handler),
  } as unknown as McpServer
  registerCardTools(server, createBoard(store))

  const call = (name: string, args: Record<string, unknown>) =>
    handlers.get(name)!({ boardId: "board-1", cardId: "card-1", ...args })
  const pushedCard = () => {
    const change = store.pushed[0]
    if (change?.store !== "cards") throw new Error("no card pushed")
    return change
  }
  return { call, pushedCard, store }
}

describe("update_card schedule", () => {
  const timed = {
    deadline: "2026-09-18",
    deadlineTime: "17:00",
    startDate: "2026-09-15",
    startTime: "09:00",
    timeZone: "Europe/Berlin",
  }

  it("stores a span with times in one group", async () => {
    const { call, pushedCard } = cardTools()
    await call("update_card", timed)

    const { record } = pushedCard()
    expect(record).toMatchObject({
      deadline: "2026-09-18",
      deadlineTime: "17:00",
      startDate: "2026-09-15",
      startTime: "09:00",
      deadlineTz: "Europe/Berlin",
    })
    expect(record.stamps.deadline).toBe(now)
    expect(record.stamps.title).toBe(synced)
  })

  it("keeps the date when only a time is set", async () => {
    const { call, pushedCard } = cardTools({ ...card, deadline: "2026-09-18" })
    await call("update_card", { deadlineTime: "08:00", timeZone: "Asia/Tokyo" })

    expect(pushedCard().record).toMatchObject({
      deadline: "2026-09-18",
      deadlineTime: "08:00",
      deadlineTz: "Asia/Tokyo",
    })
  })

  it("clears start and times when only the date is set", async () => {
    const { call, pushedCard } = cardTools({
      ...card,
      deadline: "2026-09-18",
      deadlineTime: "17:00",
      startDate: "2026-09-15",
      startTime: "09:00",
      deadlineTz: "Europe/Berlin",
    })
    await call("update_card", { deadline: "2026-09-20" })

    expect(pushedCard().record).toMatchObject({
      ...NO_SCHEDULE,
      deadline: "2026-09-20",
    })
  })

  it("rejects a time without a zone", async () => {
    const { call, store } = cardTools()
    await expect(
      call("update_card", { deadline: "2026-09-18", deadlineTime: "17:00" })
    ).rejects.toThrow(/timeZone/)
    expect(store.pushed).toEqual([])
  })

  it("rejects a start after the deadline", async () => {
    const { call } = cardTools()
    await expect(
      call("update_card", { deadline: "2026-09-18", startDate: "2026-09-20" })
    ).rejects.toThrow(/startDate/)
  })

  it("rejects an unknown zone", async () => {
    const { call } = cardTools()
    await expect(
      call("update_card", { ...timed, timeZone: "Mars/Olympus" })
    ).rejects.toThrow(/timeZone/)
  })

  it("ignores a zone with no time", async () => {
    const { call, pushedCard } = cardTools()
    await call("update_card", {
      deadline: "2026-09-18",
      timeZone: "Europe/Berlin",
    })

    expect(pushedCard().record.deadlineTz).toBeNull()
  })
})

describe("update_card", () => {
  it("stamps only the field it changed", async () => {
    const { call, pushedCard } = cardTools()
    await call("update_card", { deadline: "2026-09-18" })

    const { record, baseBody } = pushedCard()
    expect(record.stamps.deadline).toBe(now)
    expect(record.stamps.body).toBe(synced)
    expect(record.stamps.title).toBe(synced)
    expect(baseBody).toBeUndefined()
  })

  it("sends the body it appended to as the merge base", async () => {
    const { call, pushedCard } = cardTools()
    await call("update_card", { append: "reviewed" })

    const { record, baseBody } = pushedCard()
    expect(record.body).toBe(`${card.body}\n\nreviewed`)
    expect(record.stamps.body).toBe(now)
    expect(record.stamps.deadline).toBe(synced)
    expect(baseBody).toBe(card.body)
  })

  it("pushes nothing when every field already has the value", async () => {
    const { call, store } = cardTools()
    await call("update_card", { title: card.title, deadline: null })

    expect(store.pushed).toEqual([])
  })

  it("assigns a board member and stamps only users", async () => {
    const { call, pushedCard } = cardTools()
    await call("update_card", { users: ["user-1"] })

    const { record } = pushedCard()
    expect(record.users).toEqual(["user-1"])
    expect(record.stamps.users).toBe(now)
    expect(record.stamps.tags).toBe(synced)
  })

  it("refuses a user who isn't on the board", async () => {
    const { call, store } = cardTools()
    await expect(call("update_card", { users: ["user-2"] })).rejects.toThrow(
      "user-2"
    )
    expect(store.pushed).toEqual([])
  })
})

describe("create_card", () => {
  it("creates a card already assigned", async () => {
    const { call, pushedCard } = cardTools()
    await call("create_card", {
      columnId: "col-1",
      title: "New",
      users: ["user-1"],
      place: "top",
    })

    expect(pushedCard().record.users).toEqual(["user-1"])
  })
})

describe("check_task", () => {
  it("touches the body and sends the merge base", async () => {
    const { call, pushedCard } = cardTools()
    await call("check_task", { index: 0, checked: true })

    const { record, baseBody } = pushedCard()
    expect(record.body).toBe("first line\n\n- [x] task")
    expect(record.stamps.body).toBe(now)
    expect(record.stamps.title).toBe(synced)
    expect(baseBody).toBe(card.body)
  })
})

describe("move_card", () => {
  it("touches only place", async () => {
    const { call, pushedCard } = cardTools()
    await call("move_card", { place: "bottom" })

    const { record, baseBody } = pushedCard()
    expect(record.stamps.place).toBe(now)
    expect(record.stamps.body).toBe(synced)
    expect(baseBody).toBeUndefined()
  })
})

describe("delete_card", () => {
  it("touches only deleted", async () => {
    const { call, pushedCard } = cardTools()
    await call("delete_card", {})

    const { record } = pushedCard()
    expect(record.deletedAt).toBe(now)
    expect(record.stamps.deleted).toBe(now)
    expect(record.stamps.body).toBe(synced)
  })
})

describe("set_card_archived", () => {
  it("touches only archived", async () => {
    const { call, pushedCard } = cardTools()
    await call("set_card_archived", { archived: true })

    const { record } = pushedCard()
    expect(record.archived).toBe(true)
    expect(record.stamps.archived).toBe(now)
    expect(record.stamps.place).toBe(synced)
  })

  it("pushes nothing when the card is already there", async () => {
    const { call, store } = cardTools()
    await call("set_card_archived", { archived: false })

    expect(store.pushed).toEqual([])
  })
})
