import { TimeZoneSelect } from "@doska/ui-kit"
import { useState } from "react"
import { getTimeZoneSetting, setTimeZoneSetting } from "@/lib/time-zone"
import { SettingsSection } from "../section"

/** The zone card times are shown and set in. */
export function TimeZoneSection() {
  const [zone, setZone] = useState(getTimeZoneSetting)

  function choose(next: string | null) {
    setTimeZoneSetting(next)
    setZone(next)
  }

  return (
    <SettingsSection title="Time zone">
      <div className="flex flex-col gap-2">
        <span className="flex flex-col gap-1">
          <span className="text-sm">Show times in</span>
          <span className="text-xs text-muted-foreground">
            Times on cards are converted to this zone.
          </span>
        </span>
        <TimeZoneSelect value={zone} onChange={choose} />
      </div>
    </SettingsSection>
  )
}
