import { MenuItem, MenuSeparator } from "@doska/ui-kit"
import { Hash } from "lucide-react"
import { useCard } from "@doska/core"
import { cardDisplayId } from "@doska/contract"
import { copyText } from "@/lib/clipboard"

/** Copies the card's display id. Nothing to copy on a card that has never
 *  synced — its number is stamped there. */
export function CopyIdItem({ cardId }: { cardId: string }) {
  const { data: card } = useCard(cardId)

  const displayId = cardDisplayId(card?.number)
  if (!displayId) return null

  return (
    <>
      <MenuSeparator />
      <MenuItem onClick={() => void copyText(displayId)}>
        <Hash />
        Copy id
      </MenuItem>
    </>
  )
}
