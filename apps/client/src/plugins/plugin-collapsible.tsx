import type { MouseEvent, ReactNode } from "react"

function stopPropagation(event: MouseEvent) {
  event.stopPropagation()
}

export function PluginCollapsible({
  summary,
  children,
}: {
  summary: string
  children: ReactNode
}) {
  return (
    <details>
      {/* The list may sit inside a card's open-detail handler. */}
      <summary
        className="cursor-pointer text-sm text-muted-foreground select-none"
        onClick={stopPropagation}
      >
        {summary}
      </summary>
      {children}
    </details>
  )
}
