import { useState } from "react"
import { Input } from "./input"

/** The largest digit allowed at each position, given the digits before it. */
function maxDigit(digits: string): number {
  if (digits.length === 0) return 2
  if (digits.length === 1) return digits === "2" ? 3 : 9
  if (digits.length === 2) return 5
  return 9
}

/** Up to four digits, shown as `HH:MM`; a digit that can't start a valid time is dropped. */
function maskTime(text: string): string {
  let digits = ""
  for (const char of text.replace(/\D/g, "")) {
    if (digits.length === 4) break
    // "9" can only mean 09.
    if (digits === "" && Number(char) > 2) digits = `0${char}`
    else if (Number(char) <= maxDigit(digits)) digits += char
  }
  if (digits.length <= 2) return digits
  return `${digits.slice(0, 2)}:${digits.slice(2)}`
}

interface IProps {
  value: string | null
  onChange: (value: string | null) => void
}

/**
 * A 24-hour time field. Touch devices get the native picker; elsewhere the
 * native one shows AM/PM by locale, so this takes digits only.
 */
export function TimeInput({ value, onChange }: IProps) {
  const [draft, setDraft] = useState(value ?? "")
  const [shown, setShown] = useState(value)
  if (value !== shown) {
    setShown(value)
    setDraft(value ?? "")
  }

  if (window.matchMedia("(pointer: coarse)").matches) {
    return (
      <Input
        type="time"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value || null)}
      />
    )
  }

  function type(text: string) {
    const masked = maskTime(text)
    setDraft(masked)
    if (masked === "") onChange(null)
    else if (masked.length === 5) onChange(masked)
  }

  return (
    <Input
      inputMode="numeric"
      placeholder="HH:MM"
      value={draft}
      onChange={(e) => type(e.target.value)}
      onBlur={() => setDraft(value ?? "")}
      className="tabular-nums"
    />
  )
}
