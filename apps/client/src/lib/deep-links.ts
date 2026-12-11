import { db } from "@doska/core"
import { routes } from "@/lib/routes"

/** One resolver per kind of `doska://<kind>/<id>` link: the app path, or null if it's gone. */
const ROUTES = {
  // Looked up now rather than baked into the link, so it survives a move.
  async card(id: string) {
    const card = await db.getCard(id)
    if (!isLive(card)) return null
    const column = await db.getColumn(card.columnId)
    if (!isLive(column)) return null
    const board = await db.getDashboard(column.dashboardId)
    if (!isLive(board)) return null
    return `${routes.deck.to(board.id)}${routes.card.to(id)}`
  },
  async board(id: string) {
    const board = await db.getDashboard(id)
    if (!isLive(board)) return null
    return routes.deck.to(id)
  },
}

type DeepLinkKind = keyof typeof ROUTES

export interface DeepLink {
  kind: DeepLinkKind
  id: string
}

const UNREADABLE = "Doska can't open that link"

/** Parsed by hand: webviews disagree on host vs path for custom schemes. */
const LINK = /^doska:\/\/([^?#]*)/i

export function deepLink(kind: DeepLinkKind, id: string): string {
  return `doska://${kind}/${encodeURIComponent(id)}`
}

/** Null for anything that isn't a well-formed link this app knows. */
export function parseDeepLink(raw: string): DeepLink | null {
  const match = LINK.exec(raw.trim())
  if (!match) return null

  const segments = match[1].split("/").filter(Boolean)
  if (segments.length !== 2) return null
  const [kind, id] = segments.map(safeDecode)

  if (!kind || !id || !Object.hasOwn(ROUTES, kind)) return null
  return { kind: kind as DeepLinkKind, id }
}

/** Never throws: anything that goes wrong comes back as an error message. */
export async function resolveDeepLink(
  raw: string
): Promise<{ path: string } | { error: string }> {
  const link = parseDeepLink(raw)
  if (!link) return { error: UNREADABLE }
  try {
    const path = await ROUTES[link.kind](link.id)
    if (!path) return { error: `Couldn't find that ${link.kind}` }
    return { path }
  } catch (error) {
    console.error("Deep link failed", raw, error)
    return { error: UNREADABLE }
  }
}

function isLive<T extends { deletedAt: number | null }>(
  record: T | undefined
): record is T {
  return record !== undefined && record.deletedAt === null
}

function safeDecode(segment: string): string | null {
  try {
    return decodeURIComponent(segment)
  } catch {
    return null
  }
}
