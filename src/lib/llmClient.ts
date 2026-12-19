// OpenAI-compatible client for the local LLM server: listModels with cached models,
// normalizeBaseUrl, and chatStream (SSE parse with reasoning_content deltas, tool
// calls, abort support, finish-reason hints).
export interface ToolCall {
  id: string;
  type: string;
  function: {
    name: string;
    arguments: string;
  };
}

// Per-message token accounting shown under each assistant reply. inputTokens/
// outputTokens come from the server's usage/timings when it sends them, and
// fall back to a client-side estimate (~4 chars/token) otherwise - the
// `estimated` flag says which. `seconds` is GENERATION time only (first streamed
// token -> last), prefill excluded, so speed isn't dragged down by long prompts.
export interface TokenStats {
  /** Input tokens sent for this reply (system + history + prompt). Exact or estimated. */
  inputTokens: number;
  /** Tokens the model generated for this reply (answer + thinking). Exact or estimated. */
  outputTokens: number;
  /** Generation time in seconds (first streamed token -> last). Prefill excluded. */
  seconds: number;
  /** Preferred generation speed (tok/s): server-reported when available, else outputTokens/seconds. Absent on older messages. */
  tokensPerSecond?: number;
  /** true when the numbers are client-side estimates because the server sent no usage. */
  estimated?: boolean;
  /** Approximate split of the input (always an estimate, even when totals are exact). */
  breakdown?: {
    system: number;
    history: number;
    userMessage: number;
    tools: number;
  };
  /** true when the totals sum several model calls (e.g. search round + final answer). */
  multipleCalls?: boolean;
}

export interface ChatMessage {
  search_provider: string;
  role: string;
  content?: string;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  reasoning?: string;
  search_results?: SearchResult[];
  search_query?: string;
  /** UI-only token accounting for the final answer turn (absent on older messages). */
  tokenStats?: TokenStats;
}

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
}

export function normalizeBaseUrl(input: string): string {
  let url = (input ?? "").trim();
  if (url === "") {
    return "";
  }
  // Finish a bare "localhost:8080" into "http://localhost:8080".
  if (/^https?:\/\//i.test(url) === false) {
    url = `http://${url}`;
  }
  while (url.endsWith("/")) {
    url = url.slice(0, url.length - 1);
  }
  // OpenAI-compatible servers expose the API under /v1: append it when the user
  // gave only host:port, so the saved URL works for /chat/completions too - a
  // root-only server answers the /models test but then errors in chat.
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (parsed.pathname === "/" || parsed.pathname === "") {
    url = `${url}/v1`;
  }
  return url;
}

function buildHeaders(apiKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey !== "") {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }
  return headers;
}

export function connectionIssueHints(baseUrl: string): string[] {
  const hints = [
    `Your LLM server may not be running at ${baseUrl} (or the URL or port is wrong).`,
    "The LLM server may not allow requests from this page's address: Ollama needs OLLAMA_ORIGINS set, LM Studio has a CORS switch to enable, llama.cpp-style servers usually allow it by default.",
    "Your browser may have blocked access to the local network (Chrome sometimes asks permission to reach localhost - click Allow).",
  ];
  if (location.protocol === "https:") {
    hints.push("This page is https but the server address is http - the browser blocks that as mixed content (Safari is stricter).");
  }
  return hints;
}

let fetchedModels: string[] = [];

export function pickModel(current: string): string {
  if (current !== "") {
    return current;
  }
  return fetchedModels.length > 0 ? fetchedModels[0] : "";
}

export function exportedModelList(): string[] {
  return fetchedModels;
}

export async function listModels(baseUrl: string, apiKey: string): Promise<string[]> {
  const url = `${normalizeBaseUrl(baseUrl)}/models`;
  const response = await fetch(url, { headers: buildHeaders(apiKey) });
  if (!response.ok) {
    throw new Error(`Server answered ${response.status} for GET ${url}`);
  }
  const data = await response.json();
  const raw: unknown = Array.isArray(data) ? data : ((data as { data?: unknown }).data ?? []);
  const models: string[] = [];
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      const id = (entry as { id?: unknown }).id;
      if (typeof id === "string") {
        models.push(id);
      }
    }
  }
  fetchedModels = models;
  return models;
}

// What the server says about a model's token limits. All fields are null when the
// server sent no such data - the caller falls back to app defaults (256k input,
// 32k output). contextLength is the full context window (input + output);
// maxOutputTokens is the per-response generation cap the server reports, if any.
export interface ModelLimits {
  contextLength: number | null;
  maxOutputTokens: number | null;
}

// App-default token limits used when the server reports nothing: a 256k context
// window and a 32k output cap. The thinking budget defaults to half the output.
export const DEFAULT_CONTEXT_TOKENS = 262144; // 256k
export const DEFAULT_OUTPUT_TOKENS = 32768; // 32k

// Read a model's advertised token limits from its /models entry. OpenAI-style
// servers use context_length; llama.cpp servers report n_ctx (the full context
// window) and sometimes n_ctx_train. There is no standard field for the output
// cap, so maxOutputTokens stays null unless the server happens to send one -
// the caller then falls back to its default.
function readModelLimits(entry: unknown): ModelLimits {
  if (typeof entry !== "object" || entry === null) {
    return { contextLength: null, maxOutputTokens: null };
  }
  const obj = entry as Record<string, unknown>;
  const contextLength = typeof obj.context_length === "number" ? obj.context_length : typeof obj.n_ctx === "number" ? obj.n_ctx : null;
  const maxOutputTokens = typeof obj.max_output_tokens === "number" ? obj.max_output_tokens : typeof obj.max_new_tokens === "number" ? obj.max_new_tokens : null;
  return { contextLength, maxOutputTokens };
}

// Fetch /models and keep the advertised token limits per model id (module-level
// cache, same lifetime as fetchedModels). Entries without limit info simply get
// nulls - the caller applies the defaults. Failures are swallowed: limits are a
// convenience, never a gate.
export async function listModelLimits(baseUrl: string, apiKey: string): Promise<Record<string, ModelLimits>> {
  const url = `${normalizeBaseUrl(baseUrl)}/models`;
  try {
    const response = await fetch(url, { headers: buildHeaders(apiKey) });
    if (!response.ok) {
      return {};
    }
    const data = await response.json();
    const raw: unknown = Array.isArray(data) ? data : ((data as { data?: unknown }).data ?? []);
    const limits: Record<string, ModelLimits> = {};
    if (Array.isArray(raw)) {
      for (const entry of raw) {
        const id = (entry as { id?: unknown }).id;
        if (typeof id === "string") {
          limits[id] = readModelLimits(entry);
        }
      }
    }
    modelLimits = limits;
    return limits;
  } catch {
    return {};
  }
}

let modelLimits: Record<string, ModelLimits> = {};

export function exportedModelLimits(): Record<string, ModelLimits> {
  return modelLimits;
}

export interface ChatRequest {
  baseUrl: string;
  apiKey?: string;
  model: string;
  messages: ChatMessage[];
  tools?: unknown;
  temperature?: number;
  maxTokens?: number;
  /** "" = thinking off (sent as "none"), "low" | "medium" | "high" = on, undefined = server default */
  reasoningEffort?: string;
  abortController?: AbortController;
  onToken?: (text: string) => void;
  onReasoning?: (text: string) => void;
}

// Server-reported token usage / timings for one chatStream call. All fields are
// null when the server sent no such data (then the caller falls back to an
// estimate). promptTokens/completionTokens are the OpenAI usage fields;
// promptN/predictedN/promptPerSecond/predictedPerSecond are llama.cpp timings.
export interface ChatUsage {
  promptTokens: number | null;
  completionTokens: number | null;
  promptN: number | null;
  predictedN: number | null;
  promptPerSecond: number | null;
  predictedPerSecond: number | null;
}

export interface ChatResult {
  content: string;
  reasoning: string;
  toolCalls: ToolCall[] | null;
  aborted: boolean;
  usage: ChatUsage;
  /** ms timestamp of the first streamed token (reasoning or content); 0 if none. */
  firstTokenAt: number;
  /** ms timestamp of the last streamed token; 0 if none. Generation time = last - first. */
  lastTokenAt: number;
}

function emptyUsage(): ChatUsage {
  return {
    promptTokens: null,
    completionTokens: null,
    promptN: null,
    predictedN: null,
    promptPerSecond: null,
    predictedPerSecond: null,
  };
}

function errorName(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    const name = (error as { name?: unknown }).name;
    return typeof name === "string" ? name : "";
  }
  return "";
}

export async function chatStream(request: ChatRequest): Promise<ChatResult> {
  const url = `${normalizeBaseUrl(request.baseUrl)}/chat/completions`;
  const signal = request.abortController?.signal;
  const body: Record<string, unknown> = {
    model: request.model,
    messages: request.messages,
    stream: true,
    // Ask OpenAI-compatible servers to append a final usage chunk (usage.prompt_tokens /
    // usage.completion_tokens). Servers that don't know this field ignore it.
    stream_options: { include_usage: true },
  };
  if (request.temperature !== undefined) {
    body.temperature = request.temperature;
  }
  if (request.maxTokens !== undefined) {
    body.max_tokens = request.maxTokens;
  }
  if (request.tools !== undefined) {
    body.tools = request.tools;
  }
  if (request.reasoningEffort !== undefined) {
    // "" means the user chose Off: tell the server explicitly, otherwise it thinks by default.
    body.reasoning_effort = request.reasoningEffort === "" ? "none" : request.reasoningEffort;
    // If a server ignores "none", also try the llama.cpp-style switch:
    // if (request.reasoningEffort === "") body.chat_template_kwargs = { enable_thinking: false };
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: buildHeaders(request.apiKey ?? ""),
      body: JSON.stringify(body),
      signal: signal,
    });
  } catch (error) {
    if (signal?.aborted === true || errorName(error) === "AbortError") {
      return { content: "", reasoning: "", toolCalls: null, aborted: true, usage: emptyUsage(), firstTokenAt: 0, lastTokenAt: 0 };
    }
    throw error;
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Server answered ${response.status} for POST ${url}: ${detail.slice(0, 300)}`);
  }

  const reader = response.body?.getReader();
  if (reader === undefined) {
    throw new Error(`Server did not return a stream body (POST ${url})`);
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let content = "";
  let reasoning = "";
  let aborted = false;
  let finished = false;
  const toolCallsByIdx: Record<number, ToolCall> = {};
  let nextIndex = 0;
  let lastIndex = -1;

  // Server usage / timings (OpenAI usage.* and llama.cpp timings.*), captured from
  // whichever chunk carries them; null when the server sends none.
  let usagePrompt: number | null = null;
  let usageCompletion: number | null = null;
  let timingsPromptN: number | null = null;
  let timingsPredictedN: number | null = null;
  let timingsPromptPerSec: number | null = null;
  let timingsPredictedPerSec: number | null = null;
  // Generation-time window: first and last streamed token (reasoning or content).
  let firstTokenAt = 0;
  let lastTokenAt = 0;
  const stampToken = (): void => {
    const now = Date.now();
    if (firstTokenAt === 0) {
      firstTokenAt = now;
    }
    lastTokenAt = now;
  };

  const consumePayload = (payload: string): boolean => {
    if (payload === "[DONE]") {
      return true;
    }
    let parsed: { choices?: unknown; usage?: unknown; timings?: unknown };
    try {
      parsed = JSON.parse(payload);
    } catch {
      return false;
    }
    // Capture server usage / timings if this chunk carries them. The final usage
    // chunk can have an empty choices array, so parse BEFORE touching choices.
    const usageObj = parsed.usage as { prompt_tokens?: unknown; completion_tokens?: unknown } | undefined;
    if (usageObj != null) {
      if (typeof usageObj.prompt_tokens === "number") usagePrompt = usageObj.prompt_tokens;
      if (typeof usageObj.completion_tokens === "number") usageCompletion = usageObj.completion_tokens;
    }
    const timingsObj = parsed.timings as { prompt_n?: unknown; predicted_n?: unknown; prompt_per_second?: unknown; predicted_per_second?: unknown } | undefined;
    if (timingsObj != null) {
      if (typeof timingsObj.prompt_n === "number") timingsPromptN = timingsObj.prompt_n;
      if (typeof timingsObj.predicted_n === "number") timingsPredictedN = timingsObj.predicted_n;
      if (typeof timingsObj.prompt_per_second === "number") timingsPromptPerSec = timingsObj.prompt_per_second;
      if (typeof timingsObj.predicted_per_second === "number") timingsPredictedPerSec = timingsObj.predicted_per_second;
    }
    const choices = parsed.choices;
    if (!Array.isArray(choices)) {
      return false;
    }
    const firstChoice = choices[0];
    if (firstChoice == null) {
      return false;
    }
    const asObject = firstChoice as { delta?: unknown; message?: unknown };
    const delta = asObject.delta ?? asObject.message;
    if (delta == null) {
      return false;
    }
    const deltaObj = delta as {
      content?: unknown;
      reasoning_content?: unknown;
      reasoning?: unknown;
      tool_calls?: unknown;
    };
    if (typeof deltaObj.content === "string" && deltaObj.content !== "") {
      content += deltaObj.content;
      stampToken();
      if (request.onToken !== undefined) {
        request.onToken(deltaObj.content);
      }
    }
    const reasoningPiece = deltaObj.reasoning_content ?? deltaObj.reasoning;
    if (typeof reasoningPiece === "string" && reasoningPiece !== "") {
      reasoning += reasoningPiece;
      stampToken();
      if (request.onReasoning !== undefined) {
        request.onReasoning(reasoningPiece);
      }
    }
    if (Array.isArray(deltaObj.tool_calls)) {
      for (const piece of deltaObj.tool_calls) {
        const fragment = piece as { index?: unknown; id?: unknown; function?: unknown };
        const index = typeof fragment.index === "number" ? fragment.index : (lastIndex >= 0 ? lastIndex : nextIndex++);
        lastIndex = index;
        const call: ToolCall = toolCallsByIdx[index] ?? {
          id: "",
          type: "function",
          function: { name: "", arguments: "" },
        };
        if (typeof fragment.id === "string" && fragment.id !== "") {
          call.id = fragment.id;
        }
        const fn = fragment.function as { name?: unknown; arguments?: unknown } | undefined;
        if (typeof fn?.name === "string") {
          call.function.name += fn.name;
        }
        if (typeof fn?.arguments === "string") {
          call.function.arguments += fn.arguments;
        }
        toolCallsByIdx[index] = call;
      }
    }
    return false;
  };

  try {
    while (!finished) {
      const chunk = await reader.read();
      finished = chunk.done;
      buffer += decoder.decode(chunk.value ?? new Uint8Array(), { stream: true });
      let newlineIndex = buffer.indexOf("\n");
      let sawDone = false;
      while (newlineIndex >= 0) {
        const line = buffer.slice(0, newlineIndex);
        buffer = buffer.slice(newlineIndex + 1);
        const trimmed = line.trim();
        if (trimmed.startsWith("data:") && consumePayload(trimmed.slice(5).trim())) {
          sawDone = true;
          break;
        }
        newlineIndex = buffer.indexOf("\n");
      }
      if (sawDone) {
        break;
      }
      if (signal?.aborted === true) {
        aborted = true;
        break;
      }
    }
    const tail = buffer.trim();
    if (tail.startsWith("data:")) {
      consumePayload(tail.slice(5).trim());
    }
  } catch (error) {
    if (errorName(error) === "AbortError" || signal?.aborted === true) {
      aborted = true;
    } else {
      throw error;
    }
  }

  let toolCalls: ToolCall[] | null = null;
  const indices = Object.keys(toolCallsByIdx)
    .map((key) => Number(key))
    .sort((a, b) => a - b);
  if (indices.length > 0) {
    toolCalls = indices.map((index) => toolCallsByIdx[index]);
  }
  return {
    content,
    reasoning,
    toolCalls,
    aborted,
    usage: {
      promptTokens: usagePrompt,
      completionTokens: usageCompletion,
      promptN: timingsPromptN,
      predictedN: timingsPredictedN,
      promptPerSecond: timingsPromptPerSec,
      predictedPerSecond: timingsPredictedPerSec,
    },
    firstTokenAt,
    lastTokenAt,
  };
}

