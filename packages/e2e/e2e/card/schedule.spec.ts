import { readFile } from "node:fs/promises"
import { test, expect, type Page } from "@playwright/test"
import {
  addCard,
  closeDeadlinePicker,
  chipDate,
  createBoard,
  deadlineChip,
  isoIn,
  longDate,
  openDeadlinePicker,
  pickDay,
} from "../helpers"

// No DST, so every expected time holds whatever day the suite runs.
const ZONE = "Asia/Kolkata"
test.use({ timezoneId: ZONE })

const DUE = isoIn(7, ZONE)

/** A card due in 7 days at 17:00, with the picker's default 09:00 start. */
async function timedCard(page: Page, title: string) {
  await createBoard(page)
  await addCard(page, "To Do", title)
  const picker = await openDeadlinePicker(page, title)
  await picker.getByRole("button", { name: "In 7d", exact: true }).click()
  await picker.getByText("Time", { exact: true }).click()
  await picker.getByLabel("Due time").fill("17:00")
  return picker
}

test.describe("card schedule", () => {
  test("a due time shows on the chip and survives reload", async ({ page }) => {
    await timedCard(page, "Ship")
    await closeDeadlinePicker(page)

    const chip = deadlineChip(page, "Ship")
    await expect(chip).toHaveText(`${chipDate(DUE, ZONE)} 17:00`)
    await expect(chip).toHaveAttribute(
      "title",
      `${longDate(DUE)} 09:00 - ${longDate(DUE)} 17:00`
    )

    await page.reload()
    await expect(chip).toHaveText(`${chipDate(DUE, ZONE)} 17:00`)
  })

  for (const [name, days] of [
    ["a start date makes a range", 1],
    ["a range already started still shows its start", 0],
  ] as const) {
    test(name, async ({ page }) => {
      const start = isoIn(days, ZONE)
      await createBoard(page)
      await addCard(page, "To Do", "Trip")
      const picker = await openDeadlinePicker(page, "Trip")
      await picker.getByRole("button", { name: "In 7d", exact: true }).click()
      await picker.getByText("Start date", { exact: true }).click()
      await pickDay(page, start)
      await closeDeadlinePicker(page)

      // The chip drops the start's year when it matches the due day's.
      const startLabel =
        start.slice(0, 4) === DUE.slice(0, 4)
          ? chipDate(start, ZONE).slice(0, 5)
          : chipDate(start, ZONE)
      const chip = deadlineChip(page, "Trip")
      await expect(chip).toHaveText(`${startLabel} - ${chipDate(DUE, ZONE)}`)
      await expect(chip).toHaveAttribute(
        "title",
        `${longDate(start)} - ${longDate(DUE)}`
      )

      await page.reload()
      await expect(chip).toHaveText(`${startLabel} - ${chipDate(DUE, ZONE)}`)
    })
  }

  test("times are typed 24-hour, a digit at a time", async ({ page }) => {
    const picker = await timedCard(page, "Ship")
    const start = picker.getByLabel("Start time")
    await start.press("ControlOrMeta+a")
    await start.pressSequentially("09x30")
    await expect(start).toHaveValue("09:30")
    const due = picker.getByLabel("Due time")
    await due.press("ControlOrMeta+a")
    await due.pressSequentially("29:99")
    await expect(due).toHaveValue("2")
    await due.press("ControlOrMeta+a")
    await due.pressSequentially("21:45")
    await expect(due).toHaveValue("21:45")
    await closeDeadlinePicker(page)

    await expect(deadlineChip(page, "Ship")).toHaveAttribute(
      "title",
      `${longDate(DUE)} 09:30 - ${longDate(DUE)} 21:45`
    )
  })

  test("a start time after the due time is dropped", async ({ page }) => {
    const picker = await timedCard(page, "Ship")
    await picker.getByLabel("Start time").fill("19:00")

    await expect(picker.getByLabel("Start time")).toHaveValue("")
    await closeDeadlinePicker(page)
    await expect(deadlineChip(page, "Ship")).toHaveAttribute(
      "title",
      `${longDate(DUE)} 17:00`
    )
  })

  test("Clear removes the date, start and times", async ({ page }) => {
    const picker = await timedCard(page, "Ship")
    await picker.getByRole("button", { name: "Clear" }).click()
    await closeDeadlinePicker(page)

    await expect(deadlineChip(page, "Ship")).toHaveCount(0)

    const reopened = await openDeadlinePicker(page, "Ship")
    await expect(reopened.getByLabel("Due time")).toHaveCount(0)
    await expect(
      reopened.getByRole("button", { name: "Add to calendar" })
    ).toBeHidden()
  })

  test("Add to calendar puts the times in the file", async ({ page }) => {
    const picker = await timedCard(page, "Ship")

    const download = page.waitForEvent("download")
    await picker.getByRole("button", { name: "Add to calendar" }).click()
    const ics = await readFile((await (await download).path())!, "utf8")

    // 09:00 and 17:00 in Kolkata, UTC+5:30.
    const day = DUE.replaceAll("-", "")
    expect(ics).toContain(`DTSTART:${day}T033000Z`)
    expect(ics).toContain(`DTEND:${day}T113000Z`)
  })
})
