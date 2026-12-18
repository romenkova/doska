import { IDB } from "@doska/client-db"
import {
  SDK_VERSION,
  type Permission,
  type PluginManifest,
} from "@doska/plugin-sdk/protocol"

export interface InstalledPlugin {
  manifest: PluginManifest
  /** Where `doska-plugin.json` was fetched from. */
  url: string
  /** Empty for a dev plugin, which is fetched fresh instead. */
  code: string
  dev: boolean
}

const STORE = "plugins"
const PERMISSIONS: Permission[] = ["updateCard"]

class PluginDB extends IDB {
  upgrade(db: IDBDatabase) {
    if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
  }
}

// Its own database, so the plugin cache never touches the app DB's versions.
const db = new PluginDB("doska-plugins", 1)

export function listInstalled() {
  return db.getAll<InstalledPlugin>(STORE)
}

export function saveInstalled(plugin: InstalledPlugin) {
  return db.set(STORE, plugin.manifest.id, plugin)
}

export function deleteInstalled(id: string) {
  return db.delete(STORE, id)
}

/** Plugins served from this machine reload live while you work on them. */
export function isDevUrl(url: string) {
  const { hostname } = new URL(url)
  return hostname === "localhost" || hostname === "127.0.0.1"
}

async function fetchOk(url: string) {
  const response = await fetch(url, { cache: "no-store" })
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response
}

function parseManifest(value: unknown): PluginManifest {
  const manifest = value as Partial<PluginManifest> | null
  if (
    typeof manifest?.id !== "string" ||
    !/^[a-z0-9-]+$/.test(manifest.id) ||
    typeof manifest.name !== "string" ||
    typeof manifest.version !== "string" ||
    typeof manifest.main !== "string" ||
    !Array.isArray(manifest.permissions) ||
    !manifest.permissions.every((p) => PERMISSIONS.includes(p))
  )
    throw new Error("That isn't a valid doska-plugin.json.")
  if (manifest.sdk !== SDK_VERSION)
    throw new Error(
      `Built for plugin SDK ${String(manifest.sdk)}, this app runs ${SDK_VERSION}.`
    )
  return manifest as PluginManifest
}

export async function fetchPlugin(url: string) {
  const json: unknown = await (await fetchOk(url)).json().catch(() => null)
  const manifest = parseManifest(json)
  const code = await (await fetchOk(new URL(manifest.main, url).href)).text()
  return { manifest, code }
}
