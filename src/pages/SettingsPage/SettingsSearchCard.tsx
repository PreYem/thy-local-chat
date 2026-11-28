// Settings card: pick ONE free web-search provider (off / Wikipedia / SearXNG / DuckDuckGo
// via the free r.jina.ai Reader proxy), plus the SearXNG instance URL. No paid/keyed options.
import { Check } from "lucide-react";
import { Section, Field, inputClass } from "./SettingsPrimitives";

const PROVIDERS: { id: string; label: string }[] = [
  { id: "off", label: "Off - no web search" },
  { id: "wikipedia", label: "Wikipedia (free, zero setup)" },
  { id: "duckduckgo", label: "DuckDuckGo (free, via r.jina.ai proxy)" },
  { id: "searxng", label: "SearXNG (free, your own instance)" },
];

export function SettingsSearchCard(props: {
  searchProvider: string;
  searxngUrl: string;
  setSearchProvider: (value: string) => void;
  setSearxngUrl: (value: string) => void;
}) {
  return (
    <Section
      id="search"
      title="Web search"
      description="All providers are free. Wikipedia needs no setup; SearXNG needs your own instance; DuckDuckGo runs through the free r.jina.ai proxy
      (its servers see the query)."
    >
      <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Web search provider">
        {PROVIDERS.map((entry) => {
          const chosen = entry.id === props.searchProvider;
          const rowClass =
            "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-hover " +
            (chosen ? "border-muted bg-hover text-foreground" : "border-border text-muted");
          return (
            <button
              key={entry.id}
              className={rowClass}
              type="button"
              role="radio"
              aria-checked={chosen}
              onClick={() => {
                props.setSearchProvider(entry.id);
              }}
            >
              <span className="truncate">{entry.label}</span>
              {chosen ? <Check className="size-4 shrink-0" /> : null}
            </button>
          );
        })}
      </div>
      {props.searchProvider === "searxng" ? (
        <Field
          label="SearXNG instance URL"
          hint="Start the bundled local instance with the npm run searxng command, or point this at your own instance (JSON API + CORS required)."
        >
          <input
            className={inputClass}
            type="text"
            value={props.searxngUrl}
            placeholder="http://localhost:4000"
            onChange={(event) => {
              props.setSearxngUrl(event.target.value);
            }}
          />
        </Field>
      ) : null}
    </Section>
  );
}
