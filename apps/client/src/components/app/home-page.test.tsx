import { beforeEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
  desktop: true,
  loading: false,
  lastBoard: null as null | { id: string },
  navigate: vi.fn(),
}))

// No DOM here: run effects inline when the component is called.
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useEffect: (effect: () => void) => {
    effect()
  },
}))

vi.mock("wouter", () => ({ useLocation: () => ["/", state.navigate] }))
vi.mock("@/components", () => ({ Home: () => null }))
vi.mock("./app-shell", () => ({ AppShell: () => null }))
vi.mock("@/lib/platform", () => ({ isDesktop: () => state.desktop }))
vi.mock("@/lib/hooks", () => ({
  useActiveDashboard: () => ({
    dashboards: [],
    dashboardsLoading: state.loading,
    lastBoard: state.lastBoard,
    selectDashboard: vi.fn(),
    createAndOpenDashboard: vi.fn(),
  }),
}))

// The launch check runs at module load, so each test boots a fresh module.
async function launch(pathname: string) {
  vi.resetModules()
  vi.stubGlobal("window", { location: { pathname } })
  const { HomePage } = await import("./home-page")
  return HomePage
}

describe("HomePage reopening the last board", () => {
  beforeEach(() => {
    state.desktop = true
    state.loading = false
    state.lastBoard = { id: "b1" }
    state.navigate.mockReset()
  })

  it("opens the last board when the desktop app launches on Home", async () => {
    const HomePage = await launch("/")
    HomePage()
    expect(state.navigate).toHaveBeenCalledWith("~/d/b1", { replace: true })
  })

  it("waits for the board list before deciding", async () => {
    state.loading = true
    state.lastBoard = null
    const HomePage = await launch("/")
    HomePage()
    expect(state.navigate).not.toHaveBeenCalled()

    state.loading = false
    state.lastBoard = { id: "b1" }
    HomePage()
    expect(state.navigate).toHaveBeenCalledWith("~/d/b1", { replace: true })
  })

  it("only does it once per launch", async () => {
    const HomePage = await launch("/")
    HomePage()
    HomePage()
    expect(state.navigate).toHaveBeenCalledTimes(1)
  })

  it("stays on Home when there is no last board", async () => {
    state.lastBoard = null
    const HomePage = await launch("/")
    HomePage()
    expect(state.navigate).not.toHaveBeenCalled()
  })

  it("doesn't bounce back when Home is reached from a board", async () => {
    const HomePage = await launch("/d/b2")
    HomePage()
    expect(state.navigate).not.toHaveBeenCalled()
  })

  it("does nothing on the web", async () => {
    state.desktop = false
    const HomePage = await launch("/")
    HomePage()
    expect(state.navigate).not.toHaveBeenCalled()
  })
})
