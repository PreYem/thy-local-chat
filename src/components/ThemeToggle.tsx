import { Sun, Moon } from "lucide-react";

export function ThemeToggle(props: { light: boolean; onToggle: () => void }) {
  return (
    <div className="absolute top-0 right-0 flex items-center p-2 z-30">
      <button
        className={"flex size-8 cursor-pointer items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-800 " + (props.light ? "text-neutral-500 hover:bg-neutral-100" : "")}
        type="button"
        aria-label="Toggle light and dark mode"
        onClick={() => props.onToggle()}
      >
        {props.light ? (
          <Moon className="size-5" />
        ) : (
          <Sun className="size-5" />
        )}
      </button>
    </div>
  );
}
