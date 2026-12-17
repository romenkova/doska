import { useEffect } from "react"
import { useLocation } from "wouter"
import { Home } from "@/components"
import { useActiveDashboard } from "@/lib/hooks"
import { isDesktop } from "@/lib/platform"
import { routes } from "@/lib/routes"
import { AppShell } from "./app-shell"

const NO_DECK = { id: "", sort: [] }

// Read at module load
let reopenPending = isDesktop() && window.location.pathname === "/"

/** The landing screen, with no board open. */
export function HomePage() {
  const [, navigate] = useLocation()
  const {
    dashboards,
    dashboardsLoading,
    lastBoard,
    selectDashboard,
    createAndOpenDashboard,
  } = useActiveDashboard()

  useEffect(() => {
    if (!reopenPending || dashboardsLoading) return
    reopenPending = false
    if (lastBoard)
      navigate(`~${routes.deck.to(lastBoard.id)}`, { replace: true })
  }, [dashboardsLoading, lastBoard, navigate])

  return (
    <AppShell deck={NO_DECK}>
      <Home
        hasBoards={dashboards.length > 0}
        lastBoard={lastBoard}
        onContinue={() => lastBoard && selectDashboard(lastBoard.id)}
        onCreateDashboard={createAndOpenDashboard}
      />
    </AppShell>
  )
}
