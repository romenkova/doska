import {
  Button,
  ContextMenu,
  ContextMenuTrigger,
  Menu,
  MenuTrigger,
  useIsMobile,
} from "@doska/ui-kit"
import { MoreHorizontal } from "lucide-react"
import type { ReactNode } from "react"
import { CardMenuItems } from "./menu-items"

interface IProps {
  cardId: string
  onEdit: () => void
  onShowHistory: () => void
}

export function CardMenu({ cardId, onEdit, onShowHistory }: IProps) {
  return (
    <Menu>
      <MenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Card actions"
            onClick={(e) => e.stopPropagation()}
            tooltip={false}
          />
        }
      >
        <MoreHorizontal />
      </MenuTrigger>
      <CardMenuItems
        cardId={cardId}
        onEdit={onEdit}
        onShowHistory={onShowHistory}
      />
    </Menu>
  )
}

export function CardContextMenu({
  children,
  isEnabled = true,
  cardId,
  onEdit,
  onShowHistory,
}: IProps & { children: ReactNode; isEnabled?: boolean }) {
  const isMobile = useIsMobile()

  if (!isEnabled || isMobile) return children

  return (
    <ContextMenu>
      <ContextMenuTrigger>{children}</ContextMenuTrigger>
      <CardMenuItems
        align="start"
        cardId={cardId}
        onEdit={onEdit}
        onShowHistory={onShowHistory}
      />
    </ContextMenu>
  )
}
