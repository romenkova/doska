import type { DeadlineValue } from "@doska/ui-kit"
import { db, getCardDeckId } from "@doska/core"
import { revealInDownloads, saveBlob } from "@/lib/download"
import { isDesktop } from "@/lib/platform"
import { routes } from "@/lib/routes"
import { cardToIcs } from "./ics"

export async function downloadIcs(
  card: { id: string; title: string },
  schedule: DeadlineValue
): Promise<void> {
  const deckId = await getCardDeckId(card.id)
  const board = deckId ? await db.getDashboard(deckId) : undefined
  // The desktop origin is tauri://, which no calendar can open.
  const url =
    deckId && !isDesktop()
      ? `${window.location.origin}${routes.deck.to(deckId)}${routes.card.to(card.id)}`
      : undefined
  const ics = cardToIcs(card, schedule, { boardName: board?.title, url })
  const name = `${card.title || "Untitled card"}.ics`

  if (isDesktop()) {
    await revealInDownloads(name, new TextEncoder().encode(ics))
    return
  }
  saveBlob(new Blob([ics], { type: "text/calendar" }), name)
}
