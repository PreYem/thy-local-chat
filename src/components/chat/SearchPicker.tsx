// Small dropdown-style picker to choose the web-search provider
// (off/wikipedia/searxng/ddg); reports the chosen provider to App via onSet.
// Mirrors ThinkingPicker so both live side by side in the input meta row.
import { Globe } from "lucide-react";

const options: { value: string; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "wikipedia", label: "Wiki" },
  { value: "searxng", label: "SearXNG" },
  { value: "ddg", label: "DDG" },
];

function SearchPicker(props: { provider: string; onSet: (provider: string) => void }) {
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted">
      <Globe className="size-3.5 shrink-0" aria-hidden="true" />
      <div
        className="flex items-center gap-0.5 rounded-lg bg-hover p-0.5"
        role="radiogroup"
        aria-label="Web search provider"
        title="Which search engine the model may use"
      >
        {options.map((option) => {
          const active = option.value === props.provider;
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

export { SearchPicker };