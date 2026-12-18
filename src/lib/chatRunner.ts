// The chat turn loop: streams via llmClient, runs web-search tool rounds (max
// MAX_TOOL_ROUNDS), paints reasoning/content back to App, injects the title
// directive (system prompt + end of last user message) and reports the extracted
// TITLE line via onTitle(null on miss). Abort-aware end to end.
import { chatStream } from "./llmClient";
import type { ChatMessage, ToolCall } from "./llmClient";
import { WEB_SEARCH_TOOL, parseSearchQuery, runSearch } from "./webSearch";
import type { SearchResult } from "./webSearch";
import { TITLE_DIRECTIVE, extractTitleLine, hideTitleLine } from "./autoRename";

const MAX_TOOL_ROUNDS = 5;

export interface RunOptions {
  baseUrl: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  /** Approximate input budget per request; older turns are trimmed to fit. 0 = no trim. */
  maxInputTokens: number;
  /** Per-request thinking-token cap sent as reasoning_budget_tokens. 0 = no cap. */
  maxThinkingTokens: number;
  history: ChatMessage[];
  searchProvider: string;
  searxngUrl: string;
  thinkingLevel: string;
  aboutUser: string;
  titleDirective: boolean;
  onTitle: (title: string | null) => void;
  onPaint: (reasoning: string, content: string) => void;
  onTool: (query: string) => void;
  onToolDone: (results: SearchResult[], failed: boolean, hints: string[], provider: string, query: string) => void;
  onNote: (text: string) => void;
  onProvideAbort: (stop: () => void) => void;
  onDone: (appended: ChatMessage[]) => void;
  onError: (message: string) => void;
}

function assistantMessage(reasoning: string, content: string): ChatMessage {
  if (reasoning !== "") {
    return { role: "assistant", content: content, reasoning: reasoning };
  }
  return { role: "assistant", content: content };
}

// Rough token estimate for the input budget: ~4 characters per token plus a
// small per-message overhead. Approximate by design - exact tokenization would
// need the server's tokenizer, and the budget is a guardrail, not a bill.
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4) + 4;
}

// Group the stored history into atomic units so trimming never splits a
// tool-call turn away from its tool results: a lone user/assistant message,
// or an assistant tool-call message plus the tool messages that follow it.
function splitTurns(history: ChatMessage[]): ChatMessage[][] {
  const turns: ChatMessage[][] = [];
  let index = 0;

  while (index < history.length) {
    const message = history[index];

    if (message.role === "assistant" && message.tool_calls != null && message.tool_calls.length > 0) {
      const group: ChatMessage[] = [message];
      index += 1;
      while (index < history.length && history[index].role === "tool") {
        group.push(history[index]);
        index += 1;
      }
      turns.push(group);
      continue;
    }

    turns.push([message]);
    index += 1;
  }

  return turns;
}

function turnCost(turn: ChatMessage[]): number {
  let cost = 0;
  for (const message of turn) {
    cost += estimateTokens(message.content ?? "") + estimateTokens(message.reasoning ?? "");
  }
  return cost;
}

// Keep the newest whole turns that fit the budget. The newest turn is always
// kept so the request never goes empty. Returns the kept turns + drop count.
function fitHistory(turns: ChatMessage[][], budget: number): { kept: ChatMessage[][]; dropped: number } {
  let total = 0;
  for (const turn of turns) {
    total += turnCost(turn);
  }

  if (total <= budget) {
    return { kept: turns, dropped: 0 };
  }

  let used = 0;
  const kept: ChatMessage[][] = [];

  for (let i = turns.length - 1; i >= 0; i -= 1) {
    const cost = turnCost(turns[i]);
    if (used + cost > budget && kept.length > 0) {
      break;
    }
    used += cost;
    kept.unshift(turns[i]);
  }

  return { kept: kept, dropped: turns.length - kept.length };
}

async function loop(options: RunOptions, controller: AbortController): Promise<void> {
  const working: ChatMessage[] = [];
  const thinkingOff = options.thinkingLevel === "";
  let systemText = options.systemPrompt;
  if (options.aboutUser !== "") {
    systemText = systemText === "" ? `About the user: ${options.aboutUser}` : `${systemText}\n\nAbout the user: ${options.aboutUser}`;
  }
  if (thinkingOff) {
    const noThink = "Do not think or reason step by step. Give your first response directly, with no internal reasoning at all.";
    systemText = systemText === "" ? noThink : `${systemText}\n\n${noThink}`;
  }
  // The title directive is NOT added to the system prompt any more.
  // It is sent once, in the last user message, where small models follow it best.
  let systemCost = 0;
  if (systemText !== "") {
    working.push({ role: "system", content: systemText });
    systemCost = estimateTokens(systemText);
  }

  // Input budget: keep the newest whole turns that fit; trimming never splits a
  // tool-call turn away from its tool results. maxInputTokens 0 = no trim (the
  // server handles its own context).
  if (options.maxInputTokens > 0) {
    const fit = fitHistory(splitTurns(options.history), Math.max(0, options.maxInputTokens - systemCost));
    for (const turn of fit.kept) {
      for (const message of turn) {
        // ChatMessage carries UI-only extras (search_results/search_query); strip
        // them so the wire payload stays OpenAI-shaped.
        working.push({ role: message.role, content: message.content, tool_calls: message.tool_calls, tool_call_id: message.tool_call_id, reasoning: message.reasoning });
      }
    }
    if (fit.dropped > 0) {
      options.onNote(`Older messages were trimmed to fit the max-input budget (~${options.maxInputTokens.toLocaleString()} tokens).`);
    }
  } else {
    for (const message of options.history) {
      // ChatMessage carries UI-only extras (search_results/search_query); strip
      // them so the wire payload stays OpenAI-shaped.
      working.push({ role: message.role, content: message.content, tool_calls: message.tool_calls, tool_call_id: message.tool_call_id, reasoning: message.reasoning });
    }
  }
  if (options.titleDirective) {
    for (let i = working.length - 1; i >= 0; i -= 1) {
      if (working[i].role === "user") {
        working[i] = { ...working[i], content: `${working[i].content}\n\n${TITLE_DIRECTIVE}` };
        break;
      }
    }
  }
  const appended: ChatMessage[] = [];
  const tools = options.searchProvider !== "off" ? [WEB_SEARCH_TOOL] : undefined;
  let rounds = 0;

  while (true) {
    let reasoning = "";
    let content = "";
    let lastPaint = 0;
    const paint = () => {
      options.onPaint(reasoning, options.titleDirective ? hideTitleLine(content) : content);
    };
    const note = (now: number): boolean => {
      if (now - lastPaint < 180) {
        return false;
      }
      lastPaint = now;
      return true;
    };
    paint();

    const result = await chatStream({
      baseUrl: options.baseUrl,
      apiKey: options.apiKey,
      model: options.model,
      messages: working,
      temperature: options.temperature,
      maxTokens: options.maxTokens,
      maxThinkingTokens: options.maxThinkingTokens,
      reasoningEffort: options.thinkingLevel,
      tools: tools,
      abortController: controller,
      onToken: (text: string) => {
        content += text;
        if (note(Date.now())) {
          paint();
        }
      },
      onReasoning: thinkingOff
        ? undefined
        : (text: string) => {
            reasoning += text;
            if (note(Date.now())) {
              paint();
            }
          },
    });

    // Final flush (plan #27 item 2): the 180ms throttle can leave the last
    // reasoning/content pieces un-painted when the stream ends, so the live
    // bubble would miss the tail of the thinking phase. Tool-call turns are
    // skipped - their content is replaced by the tool flow below.
    if (result.toolCalls == null) {
      paint();
    }

    if (result.aborted === true) {
      if (content !== "" || reasoning !== "") {
        appended.push(assistantMessage(reasoning, options.titleDirective ? hideTitleLine(content) : content));
      }
      options.onDone(appended);
      return;
    }

    const calls: ToolCall[] | null = result.toolCalls;
    if (calls != null && tools == undefined) {
      options.onNote("The model answered with a tool call, but web search is turned off - pick a provider (Wikipedia, SearXNG, or DuckDuckGo) in the Settings page to allow searches.");
      options.onDone(appended);
      return;
    }
    if (calls != null && rounds < MAX_TOOL_ROUNDS) {
      rounds += 1;
      // Keep any stray TITLE line out of the stored tool-call turn.
      const turnContent = options.titleDirective ? extractTitleLine(result.content).stripped : result.content;
      const assistantTurn: ChatMessage = { role: "assistant", content: turnContent, tool_calls: calls };
      working.push(assistantTurn);
      appended.push(assistantTurn);
      const roundResults: SearchResult[] = [];
      const roundQueries: string[] = [];
      for (const call of calls) {
        const query = parseSearchQuery(call);
        options.onTool(query === "" ? "(no query)" : query);
        const outcome = await runSearch(query, options.searchProvider, options.searxngUrl);
        options.onToolDone(outcome.results, outcome.failed, outcome.hints, outcome.provider, query);
        if (query !== "") {
          roundQueries.push(query);
        }
        roundResults.push(...outcome.results.map((entry) => {
          return { title: entry.title, url: entry.url, snippet: entry.snippet };
        }));
        const toolTurn: ChatMessage = {
          role: "tool",
          tool_call_id: call.id,
          content: outcome.summary,
        };
        working.push(toolTurn);
        appended.push(toolTurn);
      }
      if (roundResults.length > 0) {
        assistantTurn.search_results = roundResults;
        assistantTurn.search_query = roundQueries.join("; ");
      }
      continue;
    }

    if (calls != null && rounds >= MAX_TOOL_ROUNDS) {
      options.onNote("Web search hit the limit of 5 rounds, so the search was cut off - ask again or narrow the question.");
      options.onDone(appended);
      return;
    }
    if (result.content !== "" || (!thinkingOff && result.reasoning !== "")) {
      if (options.titleDirective) {
        const titleLine = extractTitleLine(result.content);
        // Debug aid: shows what the model actually wrote at the end and what was parsed.
        // Remove once the titles are reliable.
        console.debug("[title]", { tail: result.content.slice(-160), extracted: titleLine.title });
        options.onTitle(titleLine.title);
        appended.push(assistantMessage(thinkingOff ? "" : result.reasoning, titleLine.stripped));
      } else {
        appended.push(assistantMessage(thinkingOff ? "" : result.reasoning, result.content));
      }
    }
    options.onDone(appended);
    return;
  }
}

export function run(options: RunOptions): void {
  const controller = new AbortController();
  options.onProvideAbort(() => void controller.abort());
  void loop(options, controller).then(
    () => void 0,
    (error) => {
      const message = typeof error === "object" && error !== null ? String((error as { message?: unknown }).message ?? "") : String(error);
      options.onError(message);
    },
  );
}
