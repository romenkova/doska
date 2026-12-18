import { useEffect, useId } from "react"

type Handler = (...args: never[]) => void

// Functions can't cross postMessage, so a callback prop travels as a handle
// string and the host sends `call` messages back with it.
const handlers = new Map<string, Handler>()

export function useHandle(handler: Handler | undefined) {
  const handle = useId()
  useEffect(() => {
    if (!handler) return
    handlers.set(handle, handler)
    return () => {
      handlers.delete(handle)
    }
  }, [handle, handler])
  return handler ? handle : undefined
}

export function callHandle(handle: string, args: unknown[]) {
  handlers.get(handle)?.(...(args as never[]))
}
