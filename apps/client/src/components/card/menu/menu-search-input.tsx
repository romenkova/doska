interface IProps {
  label: string
  value: string
  onChange: (value: string) => void
}

export function MenuSearchInput({ label, value, onChange }: IProps) {
  return (
    <input
      value={value}
      placeholder={`${label}…`}
      aria-label={label}
      onChange={(e) => onChange(e.target.value)}
      // The menu's typeahead would otherwise eat the keys.
      onKeyDown={(e) => {
        if (e.key !== "Escape") e.stopPropagation()
      }}
      className="mx-3 min-w-0 bg-transparent py-1.5 text-sm outline-none placeholder:text-muted-foreground"
    />
  )
}
