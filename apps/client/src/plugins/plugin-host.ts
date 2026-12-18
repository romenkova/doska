import { RemoteReceiver } from "@remote-dom/core/receivers"
import type {
  CardDates,
  HostMessage,
  PluginManifest,
  PluginMessage,
  SlotName,
  SlotProps,
  ViewInfo,
} from "@doska/plugin-sdk/protocol"
import {
  deleteInstalled,
  fetchPlugin,
  isDevUrl,
  listInstalled,
  saveInstalled,
  type InstalledPlugin,
} from "./plugin-store"

export interface LoadedPlugin {
  id: string
  manifest: PluginManifest
  port: MessagePort
  slots: SlotName[]
  boardView?: ViewInfo
  iframe: HTMLIFrameElement
}

// The plugins in this repo: whatever `pnpm build` left in plugins/*/dist.
const repoManifests = import.meta.glob<PluginManifest>(
  "../../../../plugins/*/doska-plugin.json",
  { eager: true, import: "default" }
)
const repoBundles = import.meta.glob<string>(
  "../../../../plugins/*/dist/main.js",
  { query: "?raw", import: "default" }
)

// Opaque origin, no network. The worker keeps plugin code off the main thread;
// a classic blob worker is the only kind every engine starts from here.
// The blob URL is never revoked: WebKit loses the worker if it is revoked early.
const SANDBOX = `<!doctype html>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:">
<script>
addEventListener("message", (event) => {
  if (event.source !== parent) return
  const blob = new Blob([event.data.code], { type: "text/javascript" })
  const worker = new Worker(URL.createObjectURL(blob))
  worker.postMessage(event.data.port, [event.data.port])
})
</script>`

// Replaced, never mutated, so `getPlugins` is a stable store snapshot.
let plugins: LoadedPlugin[] = []
let installed: InstalledPlugin[] = []
const devWatchers = new Map<string, ReturnType<typeof setInterval>>()
const receivers = new Map<string, RemoteReceiver>()
const versions = new Map<string, number>()
const mounted = new Map<string, string>()
const listeners = new Set<() => void>()
let started = false
let cardWriter: ((card: string, dates: CardDates) => void) | null = null
let nextMountId = 0

function notify() {
  for (const listener of listeners) listener()
}

function send(plugin: LoadedPlugin, message: HostMessage) {
  plugin.port.postMessage(message)
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

// The worker is untrusted, so its writes are checked like user input.
function isValidDates(dates: CardDates) {
  if (typeof dates.deadline !== "string" || !ISO_DATE.test(dates.deadline))
    return false
  if (dates.startDate === null) return true
  return (
    typeof dates.startDate === "string" &&
    ISO_DATE.test(dates.startDate) &&
    dates.startDate <= dates.deadline
  )
}

async function startPlugin(manifest: PluginManifest, code: string) {
  const id = manifest.id
  const iframe = document.createElement("iframe")
  iframe.sandbox.add("allow-scripts")
  iframe.hidden = true
  iframe.srcdoc = SANDBOX
  const loaded = new Promise((resolve) => (iframe.onload = resolve))
  document.body.append(iframe)
  await loaded

  const { port1, port2 } = new MessageChannel()
  port1.onmessage = ({ data }: MessageEvent<PluginMessage>) => {
    if (data.type === "ready") {
      // A reload swaps in only once the new code is up, so views never blank.
      const previous = pluginById(id)
      const next: LoadedPlugin = {
        id,
        manifest,
        port: port1,
        slots: data.slots,
        boardView: data.boardView,
        iframe,
      }
      plugins = [...plugins.filter((plugin) => plugin !== previous), next]
      notify()
      if (previous) {
        previous.port.close()
        previous.iframe.remove()
      }
      return
    }
    if (data.type === "updateCard") {
      if (
        manifest.permissions.includes("updateCard") &&
        isValidDates(data.dates)
      )
        cardWriter?.(data.card, data.dates)
      return
    }
    const receiver = receivers.get(data.id)
    // Late batches from a slot that already unmounted.
    if (!receiver) return
    receiver.connection.mutate(data.records)
    versions.set(data.id, (versions.get(data.id) ?? 0) + 1)
    notify()
  }
  iframe.contentWindow?.postMessage({ code, port: port2 }, "*", [port2])
}

function stopPlugin(id: string) {
  clearInterval(devWatchers.get(id))
  devWatchers.delete(id)
  const plugin = pluginById(id)
  if (!plugin) return
  plugins = plugins.filter((other) => other !== plugin)
  notify()
  plugin.port.close()
  plugin.iframe.remove()
}

// Polls rather than relying on one dev server's reload protocol.
function watchDevPlugin(id: string, url: string) {
  let last: string | null = null
  async function check() {
    try {
      const { manifest, code } = await fetchPlugin(url)
      if (code === last) return
      last = code
      void startPlugin(manifest, code)
    } catch {
      // The dev server isn't up yet, or is mid-rebuild.
    }
  }
  void check()
  devWatchers.set(id, setInterval(check, 1000))
}

function startInstalled(plugin: InstalledPlugin) {
  if (plugin.dev) watchDevPlugin(plugin.manifest.id, plugin.url)
  else void startPlugin(plugin.manifest, plugin.code)
}

async function startAll() {
  for (const [path, manifest] of Object.entries(repoManifests)) {
    const load = repoBundles[path.replace("doska-plugin.json", manifest.main)]
    if (load) void load().then((code) => startPlugin(manifest, code))
  }
  installed = await listInstalled()
  notify()
  for (const plugin of installed) startInstalled(plugin)
}

// Sent by the `doska-plugin-hot-reload` plugin in vite.config.ts.
import.meta.hot?.on(
  "doska:plugin-update",
  ({ id, code }: { id: string; code: string }) => {
    // Not loaded yet: its first load reads the fresh code anyway.
    const plugin = pluginById(id)
    if (plugin) void startPlugin(plugin.manifest, code)
  }
)

export function subscribe(listener: () => void) {
  if (!started) {
    started = true
    void startAll()
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getInstalled() {
  return installed
}

/** Fetches a plugin without installing it, so its permissions can be shown first. */
export function previewPlugin(url: string) {
  return fetchPlugin(url)
}

export async function installPlugin(url: string) {
  const dev = isDevUrl(url)
  const { manifest, code } = await fetchPlugin(url)
  const plugin: InstalledPlugin = { manifest, url, code: dev ? "" : code, dev }
  await saveInstalled(plugin)
  stopPlugin(manifest.id)
  installed = [
    ...installed.filter((other) => other.manifest.id !== manifest.id),
    plugin,
  ]
  notify()
  startInstalled(plugin)
}

export async function uninstallPlugin(id: string) {
  await deleteInstalled(id)
  installed = installed.filter((plugin) => plugin.manifest.id !== id)
  stopPlugin(id)
}

export function getPlugins() {
  return plugins
}

export function pluginById(id: string) {
  return plugins.find((plugin) => plugin.id === id)
}

export function pluginFor(slot: SlotName) {
  return plugins.find((plugin) => plugin.slots.includes(slot))
}

export function getVersion(slot: string) {
  const id = mounted.get(slot)
  return id === undefined ? 0 : (versions.get(id) ?? 0)
}

export function getRoot(slot: string) {
  const id = mounted.get(slot)
  return id === undefined ? undefined : receivers.get(id)?.root
}

// Each mount gets a fresh id, so batches from a StrictMode double mount can't
// land in the remount's tree.
export function mountSlot(slot: string) {
  const id = `${slot}:${nextMountId++}`
  mounted.set(slot, id)
  receivers.set(id, new RemoteReceiver())
}

export function unmountSlot(plugin: LoadedPlugin, slot: string) {
  const id = mounted.get(slot)
  if (id === undefined) return
  mounted.delete(slot)
  receivers.delete(id)
  versions.delete(id)
  send(plugin, { type: "unmount", id })
}

export function renderSlot<Name extends SlotName>(
  plugin: LoadedPlugin,
  slot: string,
  name: Name,
  props: SlotProps[Name]
) {
  const id = mounted.get(slot)
  if (id === undefined) return
  send(plugin, { type: "render", id, slot: name, props })
}

export function callHandle(
  plugin: LoadedPlugin,
  handle: string,
  args: unknown[]
) {
  send(plugin, { type: "call", handle, args })
}

/** Where plugin card writes go; set by whichever board view is open. */
export function setCardWriter(
  writer: ((card: string, dates: CardDates) => void) | null
) {
  cardWriter = writer
}
