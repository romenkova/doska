import { RemoteReceiver } from "@remote-dom/core/receivers"
import type {
  HostMessage,
  PluginMessage,
  SlotName,
  SlotProps,
} from "@doska/plugin-sdk/protocol"

export interface LoadedPlugin {
  port: MessagePort
  slots: SlotName[]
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

const plugins: LoadedPlugin[] = []
const receivers = new Map<string, RemoteReceiver>()
const versions = new Map<string, number>()
const mounted = new Map<string, string>()
const listeners = new Set<() => void>()
let started = false
let nextMountId = 0

function notify() {
  for (const listener of listeners) listener()
}

function send(plugin: LoadedPlugin, message: HostMessage) {
  plugin.port.postMessage(message)
}

async function startPlugin(load: () => Promise<string>) {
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
      plugins.push({ port: port1, slots: data.slots })
      notify()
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
    for (const load of Object.values(bundles)) void startPlugin(load)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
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
