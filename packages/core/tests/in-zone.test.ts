import { NO_SCHEDULE } from "@doska/contract"
import { inZone, zonedToUtc } from "@doska/utils"
import { describe, expect, it } from "vitest"

const berlin = {
  ...NO_SCHEDULE,
  deadline: "2026-09-18",
  deadlineTime: "17:00",
  deadlineTz: "Europe/Berlin",
}

describe("inZone", () => {
  it("leaves a schedule in the same zone alone", () => {
    expect(inZone(berlin, "Europe/Berlin")).toBe(berlin)
  })

  it("leaves a date-only schedule alone", () => {
    const dated = { ...NO_SCHEDULE, deadline: "2026-09-18" }
    expect(inZone(dated, "Asia/Tokyo")).toBe(dated)
  })

  it("moves the time, and the day with it", () => {
    expect(inZone(berlin, "Asia/Tokyo")).toEqual({
      ...berlin,
      deadline: "2026-09-19",
      deadlineTime: "00:00",
      deadlineTz: "Asia/Tokyo",
    })
  })

  it("moves a start time onto its own day", () => {
    const sameDay = { ...berlin, startTime: "09:00" }
    expect(inZone(sameDay, "Asia/Tokyo")).toMatchObject({
      startDate: "2026-09-18",
      startTime: "16:00",
      deadline: "2026-09-19",
      deadlineTime: "00:00",
    })
  })

  it("folds a span that lands on one day", () => {
    const span = {
      ...berlin,
      startDate: "2026-09-17",
      startTime: "23:30",
      deadlineTime: "02:00",
    }
    expect(inZone(span, "America/New_York")).toMatchObject({
      startDate: null,
      startTime: "17:30",
      deadline: "2026-09-17",
      deadlineTime: "20:00",
    })
  })
})

describe("zonedToUtc", () => {
  it("moves a time skipped by DST forward", () => {
    expect(
      zonedToUtc("2026-03-29", "02:30", "Europe/Berlin").toISOString()
    ).toBe("2026-03-29T01:30:00.000Z")
  })

  it("takes the later of a time that happens twice", () => {
    expect(
      zonedToUtc("2026-10-25", "02:30", "Europe/Berlin").toISOString()
    ).toBe("2026-10-25T01:30:00.000Z")
  })
})
