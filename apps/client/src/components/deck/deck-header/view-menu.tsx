import { useSyncExternalStore } from "react"
import {
  Button,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "@doska/ui-kit"
import { Check, Columns3, Rows3, type LucideIcon } from "lucide-react"
import type { DashboardView } from "@doska/core"
import { getPlugins, subscribe } from "@/plugins/plugin-host"
import { pluginIcon } from "@/plugins/plugin-icons"

interface IProps {
  view: DashboardView
  onChangeView: (view: DashboardView) => void
}

interface ViewOption {
  view: DashboardView
  title: string
  Icon: LucideIcon
}

const BUILT_IN: ViewOption[] = [
  { view: "board", title: "Columns", Icon: Columns3 },
  { view: "rows", title: "Rows", Icon: Rows3 },
]

/** Columns, rows, and any board view a plugin offers. */
export function ViewMenu({ view, onChangeView }: IProps) {
  const plugins = useSyncExternalStore(subscribe, getPlugins)
  const pluginViews: ViewOption[] = []
  for (const plugin of plugins) {
    if (!plugin.boardView) continue
    pluginViews.push({
      view: `plugin:${plugin.id}`,
      title: plugin.boardView.title,
      Icon: pluginIcon(plugin.boardView.icon),
    })
  }

  const current =
    [...BUILT_IN, ...pluginViews].find((option) => option.view === view) ??
    BUILT_IN[0]!

  function renderOption({ view: value, title, Icon }: ViewOption) {
    return (
      <MenuItem key={value} onClick={() => onChangeView(value)}>
        <Icon />
        {title}
        {value === current.view && <Check className="ml-auto" />}
      </MenuItem>
    )
  }

  return (
    <Menu>
      <MenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`View: ${current.title}`}
            className="text-muted-foreground"
            tooltip={false}
          />
        }
      >
        <current.Icon />
      </MenuTrigger>
      <MenuContent>
        {BUILT_IN.map(renderOption)}
        {pluginViews.length > 0 && <MenuSeparator />}
        {pluginViews.map(renderOption)}
      </MenuContent>
    </Menu>
  )
}
