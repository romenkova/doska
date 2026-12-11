import { CARD_FIELD_GROUP, normalizeSchedule } from "@doska/contract"
import type { CardPatch } from "../../data/mutations/card"
import { db } from "../db/db"
import { recordEdit } from "../history/record-edit"
import { sync } from "../sync"
import { touchCard } from "../sync/touch"

/** Updates a card's own fields, preserving column and position. */
export async function updateCard(id: string, patch: CardPatch): Promise<void> {
  const existing = await db.getCard(id)
  if (!existing) return
  const fields = Object.keys(patch) as (keyof CardPatch)[]
  const groups = fields.map((field) => CARD_FIELD_GROUP[field])
  const next = { ...existing, ...patch, id }
  const card = touchCard({ ...next, ...normalizeSchedule(next) }, groups)
  await db.setCard(card)
  sync.markDirty("cards", id)
  await recordEdit(card, patch, existing)
}
