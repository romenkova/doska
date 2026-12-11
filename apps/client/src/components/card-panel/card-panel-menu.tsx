import { Button, Menu, MenuItem, MenuTrigger } from "@doska/ui-kit"
import { LocateFixed, MoreHorizontal, PictureInPicture2 } from "lucide-react"
import { useState } from "react"
import { CardMenuItems } from "../card/menu/menu-items"
import { HistoryModal } from "../history/history-modal"

interface IProps {
  cardId: string
  isPreview: boolean
  onEdit: () => void
  onReveal: () => void
  onDelete: () => void
  /** Desktop only, and never inside a popout: it is already its own window. */
  onPopOut?: () => void
}

/**
 * The open card's actions: the board card's menu plus "Reveal on board". Delete
 * goes through the panel's own handler, since the panel has to close itself and
 * offer the undo toast.
 */
export function CardPanelMenu({
  cardId,
  isPreview,
  onEdit,
  onReveal,
  onDelete,
  onPopOut,
}: IProps) {
  const [historyOpen, setHistoryOpen] = useState(false)

  return (
    <>
      <Menu>
        <MenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Card actions"
              tooltip={false}
            />
          }
        >
          <MoreHorizontal />
        </MenuTrigger>
        <CardMenuItems
          cardId={cardId}
          onEdit={isPreview ? onEdit : undefined}
          onShowHistory={() => setHistoryOpen(true)}
          onDelete={onDelete}
          onRestore={onReveal}
          extra={
            <>
              <MenuItem onClick={onReveal}>
                <LocateFixed />
                Reveal on board
              </MenuItem>
              {onPopOut && (
                <MenuItem onClick={onPopOut}>
                  <PictureInPicture2 />
                  Open in new window
                </MenuItem>
              )}
            </>
          }
        />
      </Menu>
      <HistoryModal
        entityType="card"
        entityId={cardId}
        open={historyOpen}
        onOpenChange={setHistoryOpen}
      />
    </>
  )
}
