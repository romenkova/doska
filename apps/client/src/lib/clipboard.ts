import { isDesktop } from "./platform"

// Linux WebKitGTK rejects navigator.clipboard.writeText inside Tauri (#176).
export async function copyText(text: string): Promise<void> {
  if (isDesktop()) {
    const { writeText } = await import("@tauri-apps/plugin-clipboard-manager")
    await writeText(text)
    return
  }
  await navigator.clipboard.writeText(text)
}
