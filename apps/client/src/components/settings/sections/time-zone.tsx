import { deviceTimeZone } from "@doska/ui-kit"
import { useState } from "react"
import { getTimeZoneSetting, setTimeZoneSetting } from "@/lib/time-zone"
import { SettingsSection } from "../section"

const ZONES = Intl.supportedValuesOf("timeZone")

/** The zone card times are shown and set in. */
export function TimeZoneSection() {
  const [zone, setZone] = useState(getTimeZoneSetting)

  function choose(value: string) {
    const next = value || null
    setTimeZoneSetting(next)
    setZone(next)
  }

  return (
    <SettingsSection title="Time zone">
      <div className="flex items-center justify-between gap-3">
        <span className="flex flex-col gap-1">
          <span className="text-sm">Show times in</span>
          <span className="text-xs text-muted-foreground">
            Times on cards are converted to this zone.
          </span>
        </span>
        <select
          aria-label="Time zone"
          value={zone ?? ""}
          onChange={(e) => choose(e.target.value)}
          className="h-8 max-w-40 rounded-md border border-input bg-background px-2 text-sm"
        >
          <option value="">Device ({deviceTimeZone()})</option>
          {ZONES.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </div>
    </SettingsSection>
  )
}
