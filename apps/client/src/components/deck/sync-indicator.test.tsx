import type { ReactElement } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { SyncIndicator } from "./sync-indicator"

const state = vi.hoisted(() => ({ authed: true as boolean | null }))

vi.mock("@doska/ui-kit", () => ({
  Button: () => null,
  cn: (...classes: unknown[]) => classes.filter(Boolean).join(" "),
}))
vi.mock("@doska/core", () => ({
  sync: { reconcile: vi.fn() },
  useConnection: () => ({ status: "ok" }),
  useOfflineAcknowledged: () => false,
}))
vi.mock("@/lib/hooks", () => ({
  useAuth: () => ({ authed: state.authed }),
  useSyncStatus: () => ({ status: "idle", pending: 0, failures: 0 }),
}))

function label() {
  const element = SyncIndicator() as ReactElement<{ "aria-label": string }>
  return element?.props["aria-label"] ?? null
}

describe("SyncIndicator", () => {
  beforeEach(() => {
    state.authed = true
  })

  it("renders nothing when signed out", () => {
    state.authed = false
    expect(SyncIndicator()).toBeNull()
  })

  it("shows the sync state when signed in", () => {
    expect(label()).toBe("Synced")
  })

  it("shows the sync state before the session check settles", () => {
    state.authed = null
    expect(label()).toBe("Synced")
  })
})
