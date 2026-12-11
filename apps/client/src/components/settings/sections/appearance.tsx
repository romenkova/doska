import { Button } from "@doska/ui-kit"
import { useTheme, type ThemePreference } from "@/providers/theme/theme-context"
import { SettingsSection } from "../section"

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
]

export function AppearanceSection() {
  const { preference, setPreference } = useTheme()

  return (
    <SettingsSection title="Appearance">
      <div className="flex items-center justify-between gap-3">
        <span className="flex flex-col gap-1">
          <span className="text-sm">Theme</span>
        </span>
        <span className="flex items-center gap-1">
          {OPTIONS.map((option) => (
            <Button
              key={option.value}
              type="button"
              variant={preference === option.value ? "secondary" : "ghost"}
              size="sm"
              aria-pressed={preference === option.value}
              onClick={() => setPreference(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </span>
      </div>
    </SettingsSection>
  )
}
