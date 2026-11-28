// One card per web search tool call: provider label + query, then the returned
// results as clickable links. Stays visible until the turn ends.
import { Search } from "lucide-react";
import type { SearchResult } from "../../lib/webSearch";

const PROVIDER_NAMES: Record<string, string> = {
  wikipedia: "Wikipedia",
  searxng: "SearXNG",
  ddg: "DuckDuckGo",
};

function ToolCard(props: { query: string; provider: string; results: SearchResult[] }) {
  const providerName = PROVIDER_NAMES[props.provider] ?? props.provider;
  const label = providerName === "" ? "Searching" : `Searching via ${providerName}`;

  return (
    <div className="w-full min-w-0 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted">
      <div className="flex min-w-0 items-center gap-2">
        <Search className="size-4 shrink-0" />
        <span className="min-w-0 truncate text-sm">
          {label}: {props.query}
        </span>
      </div>

      {props.results.length === 0 ? null : (
        <div className="mt-2 flex min-w-0 flex-col gap-1.5">
          {props.results.map((entry, i) => {
            return (
              <a
                key={`${i}-${entry.url}`}
                className="block min-w-0 truncate text-sm text-primary hover:underline"
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {entry.title}
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

export { ToolCard };