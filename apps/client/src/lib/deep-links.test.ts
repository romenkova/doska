import { describe, expect, it } from "vitest"
import { deepLink, parseDeepLink } from "./deep-links"

describe("parseDeepLink", () => {
  it("reads a card link", () => {
    expect(parseDeepLink("doska://card/card-1")).toEqual({
      kind: "card",
      id: "card-1",
    })
  })

  it("reads a board link", () => {
    expect(parseDeepLink("doska://board/board-1")).toEqual({
      kind: "board",
      id: "board-1",
    })
  })

  it("round-trips ids that need encoding", () => {
    const id = "a b/c?d#e%"
    expect(parseDeepLink(deepLink("card", id))).toEqual({ kind: "card", id })
  })

  it("tolerates a trailing slash, query and hash", () => {
    expect(parseDeepLink("doska://card/card-1/?x=1#y")).toEqual({
      kind: "card",
      id: "card-1",
    })
  })

  it("ignores scheme case and surrounding whitespace", () => {
    expect(parseDeepLink("  DOSKA://card/card-1\n")).toEqual({
      kind: "card",
      id: "card-1",
    })
  })

  it.each([
    "",
    "not a url",
    "https://card/card-1",
    "doska://",
    "doska://card",
    "doska://card/",
    "doska://card/a/b",
    "doska://column/col-1",
    "doska://toString/x",
    "doska://card/%E0%A4%A",
  ])("rejects %j", (raw) => {
    expect(parseDeepLink(raw)).toBeNull()
  })
})
