import { db, getCardDeckId } from "@doska/core"
import { revealInDownloads, saveBlob } from "@/lib/download"
import { isDesktop } from "@/lib/platform"
import { routes } from "@/lib/routes"
import { deepLink } from "@/lib/deep-links"
import { cardToIcs } from "./ics"
import type { ScheduledCard } from "./schedule"

export async function downloadIcs(card: ScheduledCard): Promise<void> {
  const deckId = await getCardDeckId(card.id)
  const board = deckId ? await db.getDashboard(deckId) : undefined
  const url = cardLink(card.id, deckId)
  const ics = cardToIcs(card, card, { boardName: board?.title, url })
  const name = `${card.title || "Untitled card"}.ics`

  if (isDesktop()) {
    await revealInDownloads(name, new TextEncoder().encode(ics))
    return
  }
  saveBlob(new Blob([ics], { type: "text/calendar" }), name)
}

function cardLink(cardId: string, deckId: string | null): string | undefined {
  // The desktop origin is tauri://, which nothing outside the app can open.
  if (isDesktop()) return deepLink("card", cardId)
  if (!deckId) return undefined
  return `${window.location.origin}${routes.deck.to(deckId)}${routes.card.to(cardId)}`
}
