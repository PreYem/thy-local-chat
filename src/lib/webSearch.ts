// Web search tool for the model: one provider-agnostic web_search schema plus
// free-only executors (Wikipedia REST, self-hosted SearXNG JSON API, DuckDuckGo
// Lite via the keyless r.jina.ai Reader proxy) and the runSearch dispatcher.
import type { ToolCall } from "./llmClient";

export const WEB_SEARCH_TOOL: unknown = {
  type: "function",
  function: {
    name: "web_search",
    description:
      "Search the web. Returns up to 5 results as JSON: title, url, snippet.",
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

function stripHtml(value: string): string {
  const noTags = value.replace(/<[^>]*>/g, "");
  return noTags.replace(/\s+/g, " ").trim();
}

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export interface SearchOutcome {
  provider: string;
  summary: string;
  failed: boolean;
  results: SearchResult[];
  hints: string[];
  query: string;
}

function noResults(provider: string): SearchOutcome {
  return { provider: provider, summary: "Web search returned no results for this query.", failed: false, results: [], hints: [], query: "" };
}

function failed(provider: string, message: string, hints: string[]): SearchOutcome {
  return { provider: provider, summary: message, failed: true, results: [], hints: hints, query: "" };
}

function succeeded(provider: string, results: SearchResult[]): SearchOutcome {
  const items = results.map((entry) => {
    return { title: entry.title, url: entry.url, snippet: entry.snippet };
  });
  return { provider: provider, summary: JSON.stringify(items), failed: false, results: results, hints: [], query: "" };
}

async function wikiSearch(query: string): Promise<SearchOutcome> {
  const url =
    `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(query)}&gsrlimit=5&origin=*`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      return failed("wikipedia", `Web search failed: Wikipedia answered ${response.status}.`, [
        "Check your connection - the app calls en.wikipedia.org directly from the browser.",
      ]);
    }
    const data = await response.json();
    const pages = (data as { query?: { pages?: Record<string, unknown> } }).query?.pages;
    const list: SearchResult[] = [];
    if (pages != null) {
      const entries: { index: number; pageId: string; title: string; snippet: string }[] = [];
      for (const pageId in pages) {
        const page = pages[pageId] as { title?: unknown; index?: unknown; snippet?: unknown };
        entries.push({
          index: typeof page.index === "number" ? page.index : 0,
          pageId: pageId,
          title: typeof page.title === "string" ? page.title : "",
          snippet: typeof page.snippet === "string" ? stripHtml(String(page.snippet)) : "",
        });
      }
      entries.sort((a, b) => a.index - b.index);
      for (const entry of entries.slice(0, 5)) {
        list.push({ title: entry.title, url: `https://en.wikipedia.org/?curid=${entry.pageId}`, snippet: entry.snippet.slice(0, 400) });
      }
    }
    if (list.length === 0) {
      return noResults("wikipedia");
    }
    return succeeded("wikipedia", list);
  } catch {
    return failed("wikipedia", "Web search failed: Wikipedia could not be reached.", [
      "Check your connection - Wikipedia search runs in your browser against en.wikipedia.org.",
      "A browser extension or ad blocker may be blocking the request.",
    ]);
  }
}

const LOCAL_SEARXNG_URL = "http://localhost:4000";

async function searxngSearch(query: string, searxngUrl: string): Promise<SearchOutcome> {
  const base = normalizeSearchUrl(searxngUrl) || LOCAL_SEARXNG_URL;
  const url = `${base}/search?format=json&q=${encodeURIComponent(query)}`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      return failed("searxng", `Web search failed: SearXNG answered ${response.status} for GET ${url}.`, [
        "Your instance must enable the JSON API (formats: [html, json]) in its settings.yml.",
        "The instance must send Access-Control-Allow-Origin or the browser blocks the fetch.",
      ]);
    }
    const data = await response.json();
    const raw = (data as { results?: unknown }).results;
    const source: unknown[] = Array.isArray(raw) ? raw : [];
    const list: SearchResult[] = [];
    for (const entry of source.slice(0, 5)) {
      const item = entry as { title?: unknown; url?: unknown; content?: unknown };
      list.push({
        title: typeof item.title === "string" ? item.title : "",
        url: typeof item.url === "string" ? item.url : "",
        snippet: (typeof item.content === "string" ? item.content : "").slice(0, 400),
      });
    }
    if (list.length === 0) {
      return noResults("searxng");
    }
    return succeeded("searxng", list);
  } catch {
    return failed("searxng", `Web search failed for ${url}.`, [
      "The SearXNG instance may be unreachable, block this page via CORS, or refuse the JSON API.",
      "Start the bundled local instance (npm run searxng), then check the URL in Settings > Web search.",
    ]);
  }
}

// Settings probe: confirm a SearXNG instance actually answers the JSON search
// API the app uses. It fires the same request path as a real search, so CORS,
// the JSON format and reachability are all validated in one go. Never throws;
// ok === true means "good to go" even when the test query returned no results.
export async function testSearxng(url: string): Promise<{ ok: boolean; hints: string[] }> {
  const outcome = await searxngSearch("test", url);
  return { ok: outcome.failed === false, hints: outcome.hints };
}

async function ddgSearch(query: string): Promise<SearchOutcome> {
  const url = `https://r.jina.ai/https://lite.duckduckgo.com/lite/?q=${encodeURIComponent(query)}`;
  try {
    const response = await fetch(url);
    if (!response.ok) {
      return failed("ddg", `Web search failed: the DuckDuckGo proxy answered ${response.status}.`, [
        "The free r.jina.ai proxy rate-limits anonymous use - wait a moment and try again.",
      ]);
    }
    const text = await response.text();
    const list: SearchResult[] = [];
    const blockPattern = /\d+\.\[([^\]]+)\]\((https?:\/\/\S+?)\)\s*\n([^\n]*)/g;
    let match = blockPattern.exec(text);
    while (match != null && list.length < 5) {
      const rawLink = match[2];
      let realUrl = rawLink;
      const uddgMatch = rawLink.match(/[?&]uddg=([^&\s]+)/);
      if (uddgMatch != null) {
        try {
          realUrl = decodeURIComponent(uddgMatch[1]);
        } catch {
          realUrl = rawLink;
        }
      }
      const snippetLine = stripHtml(match[3]);
      list.push({ title: match[1], url: realUrl, snippet: snippetLine.slice(0, 300) });
      match = blockPattern.exec(text);
    }
    if (list.length === 0) {
      return noResults("ddg");
    }
    return succeeded("ddg", list);
  } catch {
    return failed("ddg", "Web search failed: the DuckDuckGo proxy could not be reached.", [
      "DuckDuckGo runs through r.jina.ai (free, keyless Reader proxy) - its servers see your query.",
      "Check your connection, or the proxy may be rate-limiting anonymous requests - try again later.",
    ]);
  }
}

export async function runSearch(query: string, provider: string, searxngUrl: string): Promise<SearchOutcome> {
  const outcome = provider === "wikipedia"
    ? await wikiSearch(query)
    : provider === "searxng"
      ? await searxngSearch(query, searxngUrl)
      : provider === "ddg"
        ? await ddgSearch(query)
        : failed(provider, `Web search failed: unknown provider ${provider}.`, ["Pick a provider in Settings > Web search."]);
  return { ...outcome, query: query };
}
