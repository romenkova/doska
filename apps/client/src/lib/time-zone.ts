import { queryClient } from "@doska/core"
import { isTimeZone, setTimeZone } from "@doska/ui-kit"
import { webKeyValue } from "./adapters/web-kv"

const STORAGE_KEY = "time-zone"

/** The zone picked in settings, or `null` to follow the device. */
export function getTimeZoneSetting(): string | null {
  const zone = webKeyValue.get(STORAGE_KEY)
  return zone && isTimeZone(zone) ? zone : null
}

export function setTimeZoneSetting(zone: string | null): void {
  if (zone) webKeyValue.set(STORAGE_KEY, zone)
  else webKeyValue.remove(STORAGE_KEY)
  setTimeZone(zone)
  // Digest and upcoming queries bucketed by the old zone's "today".
  void queryClient.invalidateQueries()
}

export function initTimeZone(): void {
  setTimeZone(getTimeZoneSetting())
}
