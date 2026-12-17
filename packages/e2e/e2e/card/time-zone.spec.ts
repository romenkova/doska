import { test, expect, type Page } from "@playwright/test"
import {
  addCard,
  closeDeadlinePicker,
  authenticate,
  chipDate,
  createBoard,
  deadlineChip,
  isoIn,
  longDate,
  openDeadlinePicker,
  remoteAddCard,
  remoteSetSchedule,
  signIn,
} from "../helpers"

// Both without DST, so the conversions below hold on any day.
const HOME = "Asia/Kolkata"
const TOKYO = "Asia/Tokyo"

/** Picks a zone in Settings; `null` goes back to the device's. */
async function showTimesIn(page: Page, zone: string | null): Promise<void> {
  await page.getByRole("button", { name: "Settings" }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByRole("combobox", { name: "Time zone" }).click()
  await page
    .getByRole("combobox", { name: "Search time zones" })
    .fill(zone ? zone.split("/")[1] : "Device")
  await page
    .getByRole("option", { name: zone ? `${zone} (` : "Device:" })
    .click()
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
}

/** A card due in 7 days at `time`, with no start. */
async function dueAt(page: Page, title: string, time: string) {
  await createBoard(page)
  await addCard(page, "To Do", title)
  const picker = await openDeadlinePicker(page, title)
  await picker.getByRole("button", { name: "In 7d", exact: true }).click()
  await picker.getByText("Time", { exact: true }).click()
  await picker.getByLabel("Start time").fill("")
  await picker.getByLabel("Due time").fill(time)
  await closeDeadlinePicker(page)
}

test.describe("time zone", () => {
  test.use({ timezoneId: HOME })

  test("times follow the zone picked in settings, across reloads", async ({
    page,
  }) => {
    const due = isoIn(7, HOME)
    const dueInTokyo = isoIn(8, HOME)
    await dueAt(page, "Call", "22:00")
    const chip = deadlineChip(page, "Call")
    await expect(chip).toHaveText(`${chipDate(due, HOME)} 22:00`)

    await showTimesIn(page, TOKYO)
    await expect(chip).toHaveText(`${chipDate(dueInTokyo, HOME)} 01:30`)
    // Chromium reports the device zone by its old name, Asia/Calcutta.
    await expect(chip).toHaveAttribute(
      "title",
      new RegExp(
        `^${longDate(dueInTokyo)} 01:30 \\(${longDate(due)} 22:00 Asia/(Kolkata|Calcutta)\\)$`
      )
    )

    await page.reload()
    await expect(chip).toHaveText(`${chipDate(dueInTokyo, HOME)} 01:30`)

    await showTimesIn(page, null)
    await expect(chip).toHaveText(`${chipDate(due, HOME)} 22:00`)
  })

  test("the picker edits in the picked zone", async ({ page }) => {
    const due = isoIn(7, HOME)
    await dueAt(page, "Call", "17:00")
    await showTimesIn(page, TOKYO)

    const picker = await openDeadlinePicker(page, "Call")
    await expect(picker.getByText(TOKYO)).toBeVisible()
    await expect(picker.getByLabel("Due time")).toHaveValue("20:30")
    await picker.getByLabel("Due time").fill("09:00")
    await closeDeadlinePicker(page)
    await expect(deadlineChip(page, "Call")).toHaveText(
      `${chipDate(due, HOME)} 09:00`
    )

    // 09:00 in Tokyo is 05:30 back home.
    await showTimesIn(page, null)
    await expect(deadlineChip(page, "Call")).toHaveText(
      `${chipDate(due, HOME)} 05:30`
    )
  })

  test("an old client moving the deadline clears the times", async ({
    page,
    request,
  }) => {
    await signIn(page)
    await authenticate(request)
    const boardId = await createBoard(page)
    await remoteAddCard(request, boardId, "To Do", "Legacy")
    const due = isoIn(10, HOME)
    await remoteSetSchedule(request, boardId, "Legacy", {
      deadline: due,
      deadlineTime: "17:00",
      deadlineTz: HOME,
    })
    const chip = deadlineChip(page, "Legacy")
    await expect(chip).toHaveText(`${chipDate(due, HOME)} 17:00`)

    const moved = isoIn(12, HOME)
    await remoteSetSchedule(
      request,
      boardId,
      "Legacy",
      { deadline: moved },
      { legacy: true }
    )
    await expect(chip).toHaveText(chipDate(moved, HOME))
    await expect(chip).toHaveAttribute("title", longDate(moved))
  })
})

test.describe("time zone of another device", () => {
  test.use({ timezoneId: TOKYO })

  test("a teammate's time shows in this device's zone", async ({
    page,
    request,
  }) => {
    await signIn(page)
    await authenticate(request)
    const boardId = await createBoard(page)
    await remoteAddCard(request, boardId, "To Do", "From Kolkata")
    const due = isoIn(10, TOKYO)
    await remoteSetSchedule(request, boardId, "From Kolkata", {
      deadline: due,
      deadlineTime: "22:00",
      deadlineTz: HOME,
    })

    const chip = deadlineChip(page, "From Kolkata")
    await expect(chip).toHaveText(`${chipDate(isoIn(11, TOKYO), TOKYO)} 01:30`)
    await expect(chip).toHaveAttribute(
      "title",
      `${longDate(isoIn(11, TOKYO))} 01:30 (${longDate(due)} 22:00 ${HOME})`
    )
  })
})
