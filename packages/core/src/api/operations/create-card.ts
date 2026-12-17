import { CARD_GROUPS, normalizeSchedule, type Schedule } from "@doska/contract"
import { generateKeyBetween } from "fractional-indexing"
import { fallbackCard } from "../../seed"
import { db } from "../db/db"
import { newId } from "./new-id"
import { live } from "./live"
import { sync } from "../sync"
import { touchCard } from "../sync/touch"
import type { Card } from "../../types"

/** Creates a card at the top of a column and returns its new id. */
export async function createCard(
  columnId: string,
  content: Partial<
    Pick<Card, "title" | "body" | "priority" | "tags"> & Schedule
  > = {}
): Promise<string> {
  const column = await db.getColumn(columnId)
  if (!column || !live(column))
    throw new Error(`createCard: no live column ${columnId}`)

  const id = newId("card")
  const cards = await db.getCards(columnId)
  const first = cards
    .filter(live)
    .reduce<string | null>(
      (min, c) => (min === null || c.position < min ? c.position : min),
      null
    )
  const position = generateKeyBetween(null, first)
  const draft = {
    ...fallbackCard,
    id,
    columnId,
    position,
    title: "",
    ...content,
    deletedAt: null,
  }
  const card = { ...draft, ...normalizeSchedule(draft) }
  await db.setCard(touchCard(card, CARD_GROUPS))
  sync.markDirty("cards", id)
  return id
}
