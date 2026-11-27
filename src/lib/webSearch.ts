// Web search tool definition for the model (WEB_SEARCH_TOOL schema), plus parseSearchQuery
// and webSearch running the query against the user's SearXNG instance.
import type { ToolCall } from "./llmClient";

export const WEB_SEARCH_TOOL: unknown = {
  type: "function",
  function: {
    name: "web_search",
    description:
      "Search the web with the user's own SearXNG instance. Returns up to 5 results as JSON: title, url, snippet.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "The search query.",
        },
      },
      required: ["query"],
    },
  },
};

function normalizeSearchUrl(input: string): string {
  let url = (input ?? "").trim();
  while (url.endsWith("/")) {
    url = url.slice(0, url.length - 1);
  }
  return url;
}

export function parseSearchQuery(call: ToolCall): string {
  try {
    const args = JSON.parse(call.function.arguments) as { query?: unknown };
    if (typeof args.query === "string") {
      return args.query;
    }
    return "";
  } catch {
    return "";
  }
}

export interface SearchOutcome {
  summary: string;
  failed: boolean;
}

export async function webSearch(query: string, searxngUrl: string): Promise<SearchOutcome> {
  const base = normalizeSearchUrl(searxngUrl);
  if (base === "") {
    return { summary: "Web search failed: no SearXNG URL configured.", failed: true };
  }
  const url = `${base}/search?format=json&q=${encodeURIComponent(query)}`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      return {
        summary: `Web search failed: SearXNG answered ${response.status} for GET ${url}.`,
        failed: true,
      };
    }
    const data = await response.json();
    const raw = (data as { results?: unknown }).results;
    const list: unknown[] = Array.isArray(raw) ? raw : [];
    const items: { title: string; url: string; snippet: string }[] = [];
    for (const entry of list.slice(0, 5)) {
      const item = entry as { title?: unknown; url?: unknown; content?: unknown };
      items.push({
        title: typeof item.title === "string" ? item.title : "",
        url: typeof item.url === "string" ? item.url : "",
        snippet: (typeof item.content === "string" ? item.content : "").slice(0, 400),
      });
    }
    if (items.length === 0) {
      return { summary: "Web search returned no results for this query.", failed: false };
    }
    return { summary: JSON.stringify(items), failed: false };
  } catch {
    return {
      summary:
        `Web search failed for ${url}. The SearXNG instance may be unreachable, block this page via CORS, or refuse the JSON API.`,
      failed: true,
    };
  }
}
