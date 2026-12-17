import { createElement, useEffect } from "react"
import { toast } from "react-hot-toast"
import { useLocation } from "wouter"
import { ErrorToast } from "@/components/toasts/error/error-toast"
import { resolveDeepLink } from "@/lib/deep-links"
import { isDesktop } from "@/lib/platform"

let launchLinkHandled = false

/** Opens `doska://` links in the main desktop window. */
export function DeepLinkListener() {
  const [, navigate] = useLocation()

  useEffect(() => {
    if (!isDesktop()) return

    async function open(urls: string[] | null) {
      const raw = urls?.at(-1)
      if (!raw) return
      const result = await resolveDeepLink(raw)
      if ("error" in result) {
        toast.custom(
          (t) =>
            createElement(ErrorToast, {
              visible: t.visible,
              message: result.error,
            }),
          { id: "deep-link", duration: 4000 }
        )
        return
      }
      navigate(`~${result.path}`)
    }

    const unlisten = Promise.all([
      import("@tauri-apps/plugin-deep-link"),
      import("@tauri-apps/api/window"),
    ]).then(async ([{ getCurrent, onOpenUrl }, { getCurrentWindow }]) => {
      // Every window mounts this; only the main one opens links.
      if (getCurrentWindow().label !== "main") return () => {}
      const stop = await onOpenUrl((urls) => void open(urls))
      if (!launchLinkHandled) {
        launchLinkHandled = true
        void open(await getCurrent())
      }
      return stop
    })

    return () => {
      // Unlistening straight after listen can throw inside Tauri.
      void unlisten.then((stop) => stop()).catch(() => {})
    }
  }, [navigate])

  return null
}
