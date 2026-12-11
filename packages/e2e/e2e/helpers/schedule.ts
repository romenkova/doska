import type { APIRequestContext, Page } from "@playwright/test"
import type { Schedule } from "@doska/contract"
import { cardTitled, openCardMenu } from "./card"
import { menu } from "./menu"
import { newerThan, sync, waitForChange } from "./rpc"

/* -------------------------------------------------------------------------- */
/*  Deadline schedule: dates as the app writes them, and the picker.           */
/* -------------------------------------------------------------------------- */

/** `YYYY-MM-DD`, `days` from today as a clock in `zone` reads it. */
export function isoIn(days: number, zone: string): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: zone }).format(
    new Date()
  )
  const d = new Date(`${today}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** How the chip prints a day: `DD.MM`, with the year only when it isn't this one. */
export function chipDate(iso: string, zone: string): string {
  const [year, month, day] = iso.split("-")
  return year === isoIn(0, zone).slice(0, 4)
    ? `${day}.${month}`
    : `${day}.${month}.${year}`
}

/** How the tooltip and history print a day: always `DD.MM.YYYY`. */
export function longDate(iso: string): string {
  const [year, month, day] = iso.split("-")
  return `${day}.${month}.${year}`
}

/** The calendar's name for a day, e.g. "December 18th, 2026". */
function dayName(iso: string): RegExp {
  const date = new Date(`${iso}T00:00:00Z`)
  const month = date.toLocaleString("en-US", { month: "long", timeZone: "UTC" })
  const day = date.getUTCDate()
  const suffix =
    day % 10 === 1 && day !== 11
      ? "st"
      : day % 10 === 2 && day !== 12
        ? "nd"
        : day % 10 === 3 && day !== 13
          ? "rd"
          : "th"
  return new RegExp(`${month} ${day}${suffix}, ${date.getUTCFullYear()}`)
}

/** The card's deadline chip; its tooltip holds the full schedule. */
export function deadlineChip(page: Page, title: string) {
  return cardTitled(page, title).locator("span[title]").first()
}

/** Opens the card menu's deadline picker and returns it. */
export async function openDeadlinePicker(page: Page, title: string) {
  await openCardMenu(page, title)
  await menu(page, "Card actions")
    .getByRole("menuitem", { name: "Deadline", exact: true })
    .click()
  return menu(page, "Deadline")
}

/** Clicks a day in the open picker, paging forward to its month if needed. */
export async function pickDay(page: Page, iso: string): Promise<void> {
  const picker = menu(page, "Deadline")
  const day = picker.getByRole("button", { name: dayName(iso) }).first()
  for (let i = 0; i < 3 && !(await day.isVisible()); i++)
    await picker.getByRole("button", { name: /next month/i }).click()
  await day.click()
}

const NEW_FIELDS = ["deadlineTime", "startDate", "startTime", "deadlineTz"]

/** Another client sets the card's schedule; `legacy` drops the fields old clients don't know. */
export async function remoteSetSchedule(
  request: APIRequestContext,
  boardId: string,
  title: string,
  schedule: Partial<Schedule>,
  { legacy = false } = {}
): Promise<void> {
  const target = await waitForChange(request, boardId, "cards", title)
  const at = newerThan(target.record)
  const record = {
    ...target.record,
    ...schedule,
    updatedAt: at,
    stamps: { ...target.record.stamps, deadline: at },
  }
  // An old client's record: whole for it, missing the fields it never knew.
  const sent = legacy
    ? Object.fromEntries(
        Object.entries(record).filter(([key]) => !NEW_FIELDS.includes(key))
      )
    : record
  await sync(request, {
    boardId,
    since: 0,
    changes: [{ store: "cards", record: sent as typeof record }],
  })
}
