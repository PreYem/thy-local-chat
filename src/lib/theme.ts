// App-wide light/dark theme hook: ThemeProvider + useTheme context so any component
// can read (and the toggle flip) the current theme reactively.
import { createContext, useState, useContext } from "react";
import type { ReactNode } from "react";

type Theme = "dark" | "light";

type ThemeState = {
  theme: Theme;
  toggleTheme: () => void;
};

let currentThemeState: ThemeState | null = null;

const themeContext = createContext<() => ThemeState>(() => {
  if (currentThemeState == null) {
    throw new Error("useTheme() must be called inside ThemeProvider");
  }
  return currentThemeState;
});

export function useTheme() {
  return useContext(themeContext)();
}

export function ThemeProvider(props: { children: () => ReactNode }): ReactNode {
  const [theme, setTheme] = useState<Theme>(() => {
    return document.documentElement.classList.contains("dark") ? "dark" : "light";
  });

  const toggleTheme = () => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("thy-theme", next);
    } catch {
      void 0;
    }
    document.documentElement.classList.toggle("dark", next === "dark");
    setTheme(next);
  };

  currentThemeState = { theme: theme, toggleTheme: toggleTheme };

  return props.children();
}
