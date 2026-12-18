import { createContext, useContext } from "react"

export type Theme = "dark" | "light"
export type ThemePreference = Theme | "system"

export interface ThemeValue {
  theme: Theme
  preference: ThemePreference
  setPreference: (preference: ThemePreference) => void
}

export const ThemeCtx = createContext<ThemeValue | undefined>(undefined)

export const useTheme = () => {
  const context = useContext(ThemeCtx)
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }
  return context
}
