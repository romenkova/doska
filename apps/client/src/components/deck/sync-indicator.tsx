import type { SyncState } from "@doska/sync"
import { Button, cn } from "@doska/ui-kit"
import {
  Check,
  CloudOff,
  LoaderCircle,
  PencilLine,
  TriangleAlert,
} from "lucide-react"
import {
  sync,
  useConnection,
  useOfflineAcknowledged,
  type Connection,
} from "@doska/core"
import { useAuth, useSyncStatus } from "@/lib/hooks"
import { pluralize } from "@doska/utils"

/** Resolves the live sync state into the icon, label, and tint to render. */
function view(
  { status, pending }: SyncState,
  connection: Connection,
  acknowledged: boolean
) {
  if (connection.status === "dropped") {
    const className = acknowledged
      ? "text-muted-foreground"
      : "text-destructive"
    return connection.reason === "offline"
      ? { Icon: CloudOff, label: "Offline", spin: false, className }
      : { Icon: TriangleAlert, label: "Sync failed", spin: false, className }
  }

  if (status === "syncing")
    return {
      Icon: LoaderCircle,
      label: "Syncing",
      spin: true,
      className: "text-muted-foreground",
    }
  if (status === "error")
    return {
      Icon: TriangleAlert,
      label: "Sync failed",
      spin: false,
      className: "text-destructive",
    }
  if (pending > 0)
    return {
      Icon: PencilLine,
      label: pluralize(pending, "change"),
      spin: false,
      className: "text-muted-foreground",
    }
  return {
    Icon: Check,
    label: "Synced",
    spin: false,
    className: "text-muted-foreground",
  }
}

/**
 * The board's sync status: a spinner while reconciling, an unsaved-changes
 * badge, a saved check, an offline notice, or a retry-on-click error. Clicking
 * flushes a sync now, mirroring ⌘S.
 *
 * Board-only, so it can't be the whole story — {@link OfflineToast} covers
 * the rest of the app.
 */
export function SyncIndicator() {
  const state = useSyncStatus()
  const connection = useConnection()
  const acknowledged = useOfflineAcknowledged()
  const { authed } = useAuth()

  if (authed === false) return null

  const { Icon, label, spin, className } = view(state, connection, acknowledged)

  return (
    <Button
      variant="secondary"
      aria-label={label}
      title={label}
      onClick={() => void sync.reconcile()}
      className={cn("w-25 text-muted-foreground", className)}
      tooltip={false}
    >
      <Icon className={cn(spin && "animate-spin")} />
      <span>{label}</span>
    </Button>
  )
}
