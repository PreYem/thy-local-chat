import { Sun, Moon } from "lucide-react";
import { useTheme } from "../lib/theme";

export function ThemeToggle() {
  const state = useTheme();

  return (
    <button
      className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted transition-colors hover:bg-hover"
      type="button"
      aria-label="Toggle theme"
      onClick={() => state.toggleTheme()}
    >
      {state.theme === "dark" ? (
        <Sun className="size-4" />
      ) : (
        <Moon className="size-4" />
      )}
    </button>
  );
}
