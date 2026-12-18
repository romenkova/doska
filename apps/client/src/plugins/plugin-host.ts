import { RemoteReceiver } from "@remote-dom/core/receivers"
import type {
  CardDates,
  HostMessage,
  PluginMessage,
  SlotName,
  SlotProps,
  ViewInfo,
} from "@doska/plugin-sdk/protocol"

export interface LoadedPlugin {
  /** The plugin's folder name. */
  id: string
  port: MessagePort
  slots: SlotName[]
  boardView?: ViewInfo
}

// Dev-only loading: whatever `pnpm build` left in plugins/*/dist.
const bundles = import.meta.glob<string>("../../../../plugins/*/dist/main.js", {
  query: "?raw",
  import: "default",
})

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

async function startPlugin(id: string, load: () => Promise<string>) {
  const code = await load()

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
      plugins = [
        ...plugins,
        { id, port: port1, slots: data.slots, boardView: data.boardView },
      ]
      notify()
      return
    }
    if (data.type === "updateCard") {
      if (isValidDates(data.dates)) cardWriter?.(data.card, data.dates)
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

export function subscribe(listener: () => void) {
  if (!started) {
    started = true
    for (const [path, load] of Object.entries(bundles))
      void startPlugin(pluginId(path), load)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function pluginId(path: string) {
  const parts = path.split("/")
  return parts[parts.length - 3]!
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
