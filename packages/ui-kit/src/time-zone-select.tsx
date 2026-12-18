import { Combobox } from "@base-ui/react/combobox"
import { Check, ChevronsUpDown } from "lucide-react"
import { deviceTimeZone } from "@doska/utils"

interface ZoneItem {
  /** Empty for the device's own zone. */
  value: string
  label: string
}

/** "UTC+3", "UTC+5:30", "UTC" for the zone right now. */
function offsetOf(zone: string): string {
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    timeZoneName: "shortOffset",
  })
    .formatToParts(new Date())
    .find((part) => part.type === "timeZoneName")?.value
  return (name ?? "GMT").replace("GMT", "UTC")
}

function zoneItems(): ZoneItem[] {
  const device = deviceTimeZone()
  const zones = Intl.supportedValuesOf("timeZone").map((zone) => ({
    value: zone,
    label: `${zone.replaceAll("_", " ")} (${offsetOf(zone)})`,
  }))
  return [
    {
      value: "",
      label: `Device: ${device.replaceAll("_", " ")} (${offsetOf(device)})`,
    },
    ...zones,
  ]
}

interface IProps {
  /** `null` for the device's zone. */
  value: string | null
  onChange: (zone: string | null) => void
}

/** A searchable list of every IANA zone, by name or by offset. */
export function TimeZoneSelect({ value, onChange }: IProps) {
  const items = zoneItems()
  const selected =
    items.find((item) => item.value === (value ?? "")) ?? items[0]

  return (
    <Combobox.Root
      items={items}
      value={selected}
      onValueChange={(item: ZoneItem | null) => {
        if (item) onChange(item.value || null)
      }}
      isItemEqualToValue={(item, current) => item?.value === current?.value}
    >
      <Combobox.Trigger
        aria-label="Time zone"
        className="flex h-8 w-64 items-center justify-between gap-2 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
      >
        <span className="truncate">
          <Combobox.Value />
        </span>
        <Combobox.Icon>
          <ChevronsUpDown className="size-3.5 text-muted-foreground" />
        </Combobox.Icon>
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner sideOffset={4} align="start" className="z-60">
          <Combobox.Popup
            aria-label="Time zone"
            className="w-72 max-w-(--available-width) overflow-hidden rounded-lg border bg-popover text-sm text-popover-foreground shadow-e3 outline-none"
          >
            <Combobox.Input
              aria-label="Search time zones"
              placeholder="Search zones or +3"
              className="h-9 w-full border-b bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
            />
            <Combobox.Empty className="px-3 py-2 text-muted-foreground empty:hidden">
              No zones found.
            </Combobox.Empty>
            <Combobox.List className="max-h-[min(20rem,var(--available-height))] overflow-y-auto overscroll-contain py-1 data-empty:p-0">
              {(item: ZoneItem) => (
                <Combobox.Item
                  key={item.value}
                  value={item}
                  className="flex cursor-pointer items-center gap-2 px-3 py-1.5 outline-none select-none data-highlighted:bg-muted"
                >
                  <span className="flex-1 truncate">{item.label}</span>
                  <Combobox.ItemIndicator>
                    <Check className="size-3.5" />
                  </Combobox.ItemIndicator>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  )
}
