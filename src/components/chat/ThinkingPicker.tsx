// Small dropdown-style picker to choose the reasoning effort level (""/low/
// medium/high); reports the chosen level to App via onSet callback.
import { Brain } from "lucide-react";

const options: { value: string; label: string }[] = [
  { value: "", label: "Off" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

function ThinkingPicker(props: { level: string; onSet: (level: string) => void }) {
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted">
      <Brain className="size-3.5 shrink-0" aria-hidden="true" />
      <div
        className="flex items-center gap-0.5 rounded-lg bg-hover p-0.5"
        role="radiogroup"
        aria-label="Thinking level"
        title="How much the model thinks before answering"
      >
        {options.map((option) => {
          const active = option.value === props.level;
          const buttonClass =
            "cursor-pointer rounded-md px-2 py-0.5 text-xs transition-colors " +
            (active ? "bg-surface text-foreground shadow-xs" : "text-muted hover:text-foreground");
          return (
            <button
              key={option.label}
              className={buttonClass}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                props.onSet(option.value);
              }}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export { ThinkingPicker };
