import { MenuContent, MenuItem, MenuSeparator } from "@doska/ui-kit"
import { History, Pencil, Trash2 } from "lucide-react"
import type { ReactNode } from "react"
import { fallbackCard, useCard, useUpdateCard } from "@doska/core"
import { ArchiveItem } from "./archive-item"
import { CopyIdItem } from "./copy-id-item"
import { DeadlineSub } from "./deadline-sub"
import { DeleteItem } from "./delete-item"
import { DuplicateItem } from "./duplicate-item"
import { MoveToBoardSub } from "./move-to-board-sub"
import { MoveToColumnSub } from "./move-to-column-sub"
import { PrioritySub } from "./priority-sub"
import { TagsSub } from "./tags-sub"
import { TemplateItem } from "./template-item"
import { UsersSub } from "./users-sub"

interface IProps {
  cardId: string
  /** Leave out to hide Edit. */
  onEdit?: () => void
  onShowHistory: () => void
  align?: "start" | "center" | "end"
  /** Items right under Edit, for the open card's own actions. */
  extra?: ReactNode
  /** Replaces the default delete, for a caller that has to close itself first. */
  onDelete?: () => void
  onRestore?: () => void
}

/** Everything the viewer can do to a card, on the board or opened. */
export function CardMenuItems({
  cardId,
  onEdit,
  onShowHistory,
  align = "end",
  extra,
  onDelete,
  onRestore,
}: IProps) {
  const { data: card = fallbackCard } = useCard(cardId)
  const { mutate: updateCard } = useUpdateCard(cardId)

  return (
    <MenuContent align={align} onClick={(e) => e.stopPropagation()}>
      {onEdit && (
        <MenuItem onClick={onEdit}>
          <Pencil />
          Edit
        </MenuItem>
      )}
      {extra}
      <DuplicateItem cardId={cardId} />
      <MenuSeparator />
      <MoveToColumnSub cardId={cardId} />
      <MoveToBoardSub cardId={cardId} />
      <MenuSeparator />
      <PrioritySub card={card} onPatch={updateCard} />
      <TagsSub card={card} onPatch={updateCard} />
      <UsersSub card={card} onPatch={updateCard} />
      <DeadlineSub card={card} onPatch={updateCard} />
      <CopyIdItem cardId={cardId} />
      <TemplateItem cardId={cardId} />
      <MenuItem onClick={onShowHistory}>
        <History />
        History
      </MenuItem>
      <MenuSeparator />
      <ArchiveItem
        cardId={cardId}
        title={card.title}
        archived={Boolean(card.archived)}
        onRestore={onRestore}
      />
      {onDelete ? (
        <MenuItem onClick={onDelete} variant="destructive">
          <Trash2 />
          Delete
        </MenuItem>
      ) : (
        <DeleteItem cardId={cardId} />
      )}
    </MenuContent>
  )
}
