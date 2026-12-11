import { useEffect, useState, type ReactNode } from "react"
import { ThemeCtx, type Theme, type ThemePreference } from "./theme-context"

const DARK_QUERY = "(prefers-color-scheme: dark)"

function isPreference(value: string | null): value is ThemePreference {
  return value === "dark" || value === "light" || value === "system"
}

function systemTheme(): Theme {
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light"
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() => {
    const stored = localStorage.getItem("theme")
    return isPreference(stored) ? stored : "system"
  })
  const [system, setSystem] = useState<Theme>(systemTheme)
  const theme = preference === "system" ? system : preference

  useEffect(() => {
    const query = window.matchMedia(DARK_QUERY)
    const onChange = () => setSystem(systemTheme())
    query.addEventListener("change", onChange)
    return () => query.removeEventListener("change", onChange)
  }, [])

  useEffect(() => {
    document.documentElement.classList.remove("light", "dark")
    document.documentElement.classList.add(theme)
  }, [theme])

  const setPreference = (next: ThemePreference) => {
    localStorage.setItem("theme", next)
    setPreferenceState(next)
  }

  return (
    <ThemeCtx.Provider value={{ theme, preference, setPreference }}>
      {children}
    </ThemeCtx.Provider>
  )
}
