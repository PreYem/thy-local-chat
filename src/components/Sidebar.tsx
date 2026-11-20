import { MessageSquare, SquarePlus } from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";

function Sidebar() {
  return (
    <aside className="flex h-full w-64 shrink-0 flex-col gap-4 border-r border-border bg-sidebar p-4">
      <div className="flex items-center gap-2 px-1">
        <MessageSquare className="size-5 text-muted" />
        <span className="font-semibold text-foreground">Thy Local Chat</span>
      </div>
      <button
        className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted transition-colors hover:bg-hover"
        type={"button"}
      >
        <SquarePlus className="size-4" />
        New chat
      </button>
      <div className="flex flex-1 flex-col gap-1 overflow-y-auto" />
      <ThemeToggle />
    </aside>
  );
}

export { Sidebar };
