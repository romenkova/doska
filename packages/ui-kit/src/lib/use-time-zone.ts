import { useSyncExternalStore } from "react"
import { localTimeZone, subscribeTimeZone } from "@doska/utils"

/** The zone times are shown in, re-rendering the caller when it changes. */
export function useTimeZone(): string {
  return useSyncExternalStore(subscribeTimeZone, localTimeZone)
}
