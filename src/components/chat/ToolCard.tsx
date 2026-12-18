// One card per web search tool call: provider label + query, then the returned
// results as clickable links (each with the site's own favicon). Stays visible
// until the turn ends.
import { useState } from "react";
import { Globe, Search } from "lucide-react";
import type { SearchResult } from "../../lib/webSearch";

const PROVIDER_NAMES: Record<string, string> = {
  wikipedia: "Wikipedia",
  searxng: "SearXNG",
  ddg: "DuckDuckGo",
};

// A result's favicon, fetched from the site's own origin (/favicon.ico). Falls
// back to a local Globe glyph when the URL is unusable or the image fails, so no
// third-party favicon service is ever contacted (keeps the no-remote-assets rule).
function Favicon(props: { url: string }) {
  const [failed, setFailed] = useState(false);
  let src = "";

  try {
    src = new URL(props.url).origin + "/favicon.ico";
  } catch {
    src = "";
  }

  if (src === "" || failed) {
    return <Globe className="size-3.5 shrink-0 text-muted" aria-hidden="true" />;
  }

  return (
    <img
      src={src}
      className="size-3.5 shrink-0 rounded-sm"
      alt=""
      aria-hidden="true"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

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
                className="flex min-w-0 items-center gap-2 text-sm text-primary hover:underline"
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Favicon url={entry.url} />
                <span className="min-w-0 truncate">{entry.title}</span>
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}

export { ToolCard };