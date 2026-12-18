import {
  Calendar,
  ChartGantt,
  ChartLine,
  Clock,
  Grid3x3,
  LayoutList,
  Map,
  Network,
  Puzzle,
  Table,
  type LucideIcon,
} from "lucide-react"

// A fixed set, so plugin views look like the rest of the app and ship no images.
const ICONS: Record<string, LucideIcon> = {
  calendar: Calendar,
  "chart-gantt": ChartGantt,
  "chart-line": ChartLine,
  clock: Clock,
  grid: Grid3x3,
  list: LayoutList,
  map: Map,
  network: Network,
  table: Table,
}

export function pluginIcon(name: string | undefined): LucideIcon {
  return (name && ICONS[name]) || Puzzle
}
