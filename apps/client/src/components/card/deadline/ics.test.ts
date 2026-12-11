import { describe, expect, it } from "vitest"
import { NO_DEADLINE } from "@doska/ui-kit"
import { cardToIcs } from "./ics"

const card = { id: "card-1", title: "Ship it" }
const allDay = { ...NO_DEADLINE, deadline: "2026-12-31" }

function lines(ics: string) {
  return ics.split("\r\n")
}

describe("cardToIcs", () => {
  it("uses CRLF line endings throughout", () => {
    const ics = cardToIcs(card, allDay)
    expect(ics.endsWith("\r\n")).toBe(true)
    expect(ics.replaceAll("\r\n", "")).not.toMatch(/[\r\n]/)
  })

  it("writes an all-day event ending the next day", () => {
    const out = lines(cardToIcs(card, allDay))
    expect(out).toContain("DTSTART;VALUE=DATE:20261231")
    expect(out).toContain("DTEND;VALUE=DATE:20270101")
  })

  it("keys the event on the card id", () => {
    expect(lines(cardToIcs(card, allDay))).toContain("UID:card-1@doska")
  })

  it("escapes text special characters in the title", () => {
    const ics = cardToIcs({ ...card, title: "a,b;c\\d\ne" }, allDay)
    expect(lines(ics)).toContain("SUMMARY:a\\,b\\;c\\\\d\\ne")
  })

  it("falls back to a placeholder title", () => {
    expect(lines(cardToIcs({ ...card, title: "" }, allDay))).toContain(
      "SUMMARY:Untitled card"
    )
  })

  it("folds long lines at 75 octets without splitting characters", () => {
    const title = "ж".repeat(100)
    const ics = cardToIcs({ ...card, title }, allDay)
    const summary = ics.slice(
      ics.indexOf("SUMMARY:"),
      ics.indexOf("TRANSP:")
    )
    const parts = summary.split("\r\n").filter(Boolean)
    expect(parts.length).toBeGreaterThan(1)
    for (const part of parts)
      expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75)
    expect(parts.slice(1).every((p) => p.startsWith(" "))).toBe(true)
    expect(parts.map((p, i) => (i ? p.slice(1) : p)).join("")).toBe(
      `SUMMARY:${title}`
    )
  })

  it("marks the event free, not busy", () => {
    expect(lines(cardToIcs(card, allDay))).toContain("TRANSP:TRANSPARENT")
  })

  it("puts the board and card link in the description", () => {
    const url = "https://doska.test/d/board-1/c/card-1"
    const out = lines(cardToIcs(card, allDay, { boardName: "Launch, v2", url }))
    expect(out).toContain(`URL:${url}`)
    expect(out.join("")).toContain(`DESCRIPTION:Launch\\, v2\\n${url}`)
  })

  it("leaves out the description with nothing to put in it", () => {
    expect(cardToIcs(card, allDay)).not.toMatch(/DESCRIPTION|URL:/)
  })
})
