import { Desktop, Moon, Sun } from "@phosphor-icons/react";

import { useTheme, type ThemePreference } from "../theme";

const OPTIONS: { id: ThemePreference; label: string; icon: typeof Sun }[] = [
  { id: "system", label: "System", icon: Desktop },
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
];

export function ThemeSwitcher() {
  const { preference, setPreference } = useTheme();
  return (
    <div className="docs-theme" role="group" aria-label="Theme">
      {OPTIONS.map((option) => {
        const Icon = option.icon;
        return (
          <button type="button" key={option.id} aria-pressed={preference === option.id} onClick={() => setPreference(option.id)}>
            <Icon size={16} aria-hidden="true" />
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
