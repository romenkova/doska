import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { cn } from "./lib/cn"
import { focusTriggerOnKeyboardClose } from "./lib/final-focus"

function Popover({ ...props }: PopoverPrimitive.Root.Props) {
  return <PopoverPrimitive.Root data-slot="popover" {...props} />
}

function PopoverTrigger({ ...props }: PopoverPrimitive.Trigger.Props) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />
}

function PopoverContent({
  className,
  side = "bottom",
  sideOffset = 4,
  align = "start",
  children,
  ...props
}: PopoverPrimitive.Popup.Props &
  Pick<PopoverPrimitive.Positioner.Props, "align" | "side" | "sideOffset">) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        align={align}
        side={side}
        sideOffset={sideOffset}
        className="z-60"
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          finalFocus={focusTriggerOnKeyboardClose}
          className={cn(
            "overflow-hidden rounded-lg border bg-popover",
            "text-popover-foreground shadow-e3 outline-none",
            "transition-[opacity,transform] duration-50",
            "data-ending-style:opacity-0 data-starting-style:opacity-0",
            "data-starting-style:scale-95",
            className
          )}
          {...props}
        >
          {children}
        </PopoverPrimitive.Popup>
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  )
}

export { Popover, PopoverTrigger, PopoverContent }
