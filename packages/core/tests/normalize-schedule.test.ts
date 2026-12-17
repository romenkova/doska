import { NO_SCHEDULE, normalizeSchedule } from "@doska/contract"
import { describe, expect, it } from "vitest"

const timed = {
  deadline: "2026-09-18",
  deadlineTime: "17:00",
  startDate: "2026-09-15",
  startTime: "09:00",
  deadlineTz: "Europe/Berlin",
}

describe("normalizeSchedule", () => {
  it("keeps a valid schedule as is", () => {
    expect(normalizeSchedule(timed)).toEqual(timed)
  })

  it("clears everything without a deadline", () => {
    expect(normalizeSchedule({ ...timed, deadline: null })).toEqual(NO_SCHEDULE)
  })

  it("drops a start after the deadline", () => {
    expect(normalizeSchedule({ ...timed, startDate: "2026-09-19" })).toEqual({
      ...timed,
      startDate: null,
    })
  })

  it("drops a start time after the due time on the same day", () => {
    const sameDay = { ...timed, startDate: null, startTime: "18:00" }
    expect(normalizeSchedule(sameDay)).toEqual({ ...sameDay, startTime: null })
  })

  it("keeps a later start time on an earlier day", () => {
    const span = { ...timed, startTime: "18:00" }
    expect(normalizeSchedule(span)).toEqual(span)
  })

  it("drops times without a zone, since nothing can stand in for one", () => {
    expect(normalizeSchedule({ ...timed, deadlineTz: null })).toEqual({
      ...timed,
      deadlineTime: null,
      startTime: null,
      deadlineTz: null,
    })
  })

  it("drops times in an unknown zone", () => {
    expect(normalizeSchedule({ ...timed, deadlineTz: "Mars/Olympus" })).toEqual(
      {
        ...timed,
        deadlineTime: null,
        startTime: null,
        deadlineTz: null,
      }
    )
  })

  it("drops a zone with no time", () => {
    const dated = {
      ...NO_SCHEDULE,
      deadline: "2026-09-18",
      deadlineTz: "Europe/Berlin",
    }
    expect(normalizeSchedule(dated)).toEqual({ ...dated, deadlineTz: null })
  })

  it("drops malformed values", () => {
    expect(
      normalizeSchedule({
        ...timed,
        startDate: "15.09.2026",
        deadlineTime: "5pm",
      })
    ).toEqual({ ...timed, startDate: null, deadlineTime: null })
  })
})
