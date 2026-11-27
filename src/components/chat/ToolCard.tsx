// One-line card shown while a web search tool call runs: globe icon + query text.
import { Earth } from "lucide-react";

function ToolCard(props: { query: string }) {
  return (
    <div className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted">
      <Earth className="inline size-4" />
      <span className="text-sm">Searching the web: {props.query}</span>
    </div>
  );
}

export { ToolCard };
