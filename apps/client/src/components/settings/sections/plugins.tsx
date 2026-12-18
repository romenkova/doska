import { useState, useSyncExternalStore } from "react"
import { Button, Input } from "@doska/ui-kit"
import { Trash2 } from "lucide-react"
import type { Permission, PluginManifest } from "@doska/plugin-sdk/protocol"
import {
  getInstalled,
  installPlugin,
  previewPlugin,
  subscribe,
  uninstallPlugin,
} from "@/plugins/plugin-host"
import { isDevUrl } from "@/plugins/plugin-store"
import { SettingsSection } from "../section"

const PERMISSION_LABELS: Record<Permission, string> = {
  updateCard: "Change card dates",
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}

/** Plugins added by URL; a localhost URL reloads live while you develop it. */
export function PluginsSection() {
  const installed = useSyncExternalStore(subscribe, getInstalled)
  const [url, setUrl] = useState("")
  const [preview, setPreview] = useState<PluginManifest | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  function fetchPreview(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault()
    void run(async () => {
      const { manifest } = await previewPlugin(url.trim())
      setPreview(manifest)
    })
  }

  function install() {
    void run(async () => {
      await installPlugin(url.trim())
      setPreview(null)
      setUrl("")
    })
  }

  return (
    <SettingsSection title="Plugins">
      {installed.map(({ manifest, dev }) => (
        <div key={manifest.id} className="flex items-center gap-2 text-sm">
          <span>{manifest.name}</span>
          <span className="text-xs text-muted-foreground">
            {dev ? "live from localhost" : manifest.version}
          </span>
          <Button
            variant="ghost"
            size="icon-sm"
            className="ml-auto text-muted-foreground"
            aria-label={`Remove ${manifest.name}`}
            onClick={() => void run(() => uninstallPlugin(manifest.id))}
          >
            <Trash2 />
          </Button>
        </div>
      ))}

      {preview ? (
        <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/30 p-3 text-sm">
          <span className="font-medium">
            {preview.name}{" "}
            <span className="font-normal text-muted-foreground">
              {isDevUrl(url.trim()) ? "live from localhost" : preview.version}
            </span>
          </span>
          <span className="text-xs text-muted-foreground">
            {preview.permissions.length === 0
              ? "Can only show things."
              : `Can: ${preview.permissions.map((p) => PERMISSION_LABELS[p]).join(", ")}.`}
          </span>
          <div className="flex gap-2">
            <Button size="sm" disabled={busy} onClick={install}>
              Install
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setPreview(null)
                setError(null)
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={fetchPreview} className="flex items-center gap-2">
          <Input
            name="plugin-url"
            autoComplete="off"
            placeholder="https://…/doska-plugin.json"
            value={url}
            onChange={(e) => {
              setUrl(e.target.value)
              setError(null)
            }}
          />
          <Button
            type="submit"
            size="sm"
            className="shrink-0"
            disabled={busy || !url.trim()}
          >
            Add
          </Button>
        </form>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </SettingsSection>
  )
}
