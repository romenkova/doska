import { beforeEach, describe, expect, it, vi } from "vitest"
import { db } from "@doska/core"
import { resolveDeepLink } from "./deep-links"

const store = vi.hoisted(() => ({
  cards: new Map<string, object>(),
  columns: new Map<string, object>(),
  boards: new Map<string, object>(),
}))

vi.mock("@doska/core", () => ({
  db: {
    getCard: async (id: string) => store.cards.get(id),
    getColumn: async (id: string) => store.columns.get(id),
    getDashboard: async (id: string) => store.boards.get(id),
  },
}))

beforeEach(() => {
  store.cards.clear()
  store.columns.clear()
  store.boards.clear()
  store.boards.set("b1", { id: "b1", deletedAt: null })
  store.columns.set("col1", { id: "col1", dashboardId: "b1", deletedAt: null })
  store.cards.set("c1", { id: "c1", columnId: "col1", deletedAt: null })
})

describe("resolveDeepLink", () => {
  it("opens a card on its current board", async () => {
    expect(await resolveDeepLink("doska://card/c1")).toEqual({
      path: "/d/b1/c/c1",
    })
  })

  it("opens a board", async () => {
    expect(await resolveDeepLink("doska://board/b1")).toEqual({ path: "/d/b1" })
  })

  it("turns a failed lookup into an error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    vi.spyOn(db, "getColumn").mockRejectedValueOnce(new Error("boom"))
    expect(await resolveDeepLink("doska://card/c1")).toEqual({
      error: "Doska can't open that link",
    })
  })

  it("rejects a malformed link", async () => {
    expect(await resolveDeepLink("doska://nope")).toEqual({
      error: "Doska can't open that link",
    })
  })

  it.each([
    ["an unknown card", () => store.cards.delete("c1")],
    [
      "a trashed card",
      () => store.cards.set("c1", { columnId: "col1", deletedAt: 1 }),
    ],
    [
      "a card in a deleted column",
      () => store.columns.set("col1", { dashboardId: "b1", deletedAt: 1 }),
    ],
    [
      "a card on a deleted board",
      () => store.boards.set("b1", { id: "b1", deletedAt: 1 }),
    ],
  ])("can't find %s", async (_, setup) => {
    setup()
    expect(await resolveDeepLink("doska://card/c1")).toEqual({
      error: "Couldn't find that card",
    })
  })

  it("can't find a deleted board", async () => {
    store.boards.set("b1", { id: "b1", deletedAt: 1 })
    expect(await resolveDeepLink("doska://board/b1")).toEqual({
      error: "Couldn't find that board",
    })
  })
})
