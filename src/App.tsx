import { Sidebar } from "./components/Sidebar";
import { ChatArea } from "./components/ChatArea";
import { InputBar } from "./components/InputBar";
import { ThemeToggle } from "./components/ThemeToggle";
import { loadSettings, saveSettings } from "./lib/storage";
import type { Settings } from "./lib/storage";
import { useState } from "react";

function App() {
  const saved: Settings = loadSettings();
  const [light, setLight] = useState(saved.theme === "light");

  const toggleTheme = () => {
    const current = loadSettings();
    const nextTheme: "dark" | "light" = current.theme === "light" ? "dark" : "light";
    void saveSettings({ ...current, theme: nextTheme });
    setLight(nextTheme === "light");
  };

  return (
    <div className={"flex h-screen w-full bg-neutral-900 text-neutral-100 " + (light ? "bg-neutral-100 text-neutral-800" : "")}>
      <Sidebar light={light} />
      <main className="flex min-w-0 flex-1 flex-col">
        <ChatArea light={light} />
        <InputBar light={light} />
      </main>
      <ThemeToggle light={light} onToggle={toggleTheme} />
    </div>
  );
}

export { App };
