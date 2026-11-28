// One card per web search tool call: provider label + query, then the returned
// results as clickable links. Stays visible until the turn ends.
import { Earth, ScanSearch } from "lucide-react";
import type { SearchResult } from "../../lib/webSearch";

const PROVIDER_NAMES: Record<string, string> = {
  wikipedia: "Wikipedia",
  searxng: "SearXNG",
  ddg: "DuckDuckGo",
};

function ToolCard(props: { query: string; provider: string; results: SearchResult[] }) {
  const providerName = PROVIDER_NAMES[props.provider] ?? props.provider;
  return (
    <div className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted">
      <ScanSearch className="inline size-4 mr-1" />
      <span className="text-sm">
        Searching via {providerName}: {props.query}
      </span>
      {props.results.length === 0 ? null : (
        <div className="flex flex-col gap-1.5 mt-2">
          {props.results.map((entry) => {
            return (
              <a key={entry.url} className="block text-sm text-primary hover:underline truncate" href={entry.url} target="_blank" rel="noopener">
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
