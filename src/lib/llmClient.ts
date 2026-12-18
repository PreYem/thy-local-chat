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

export interface ChatMessage {
  search_provider: string;
  role: string;
  content?: string;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  reasoning?: string;
  search_results?: SearchResult[];
  search_query?: string;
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

export interface ChatRequest {
  baseUrl: string;
  apiKey?: string;
  model: string;
  messages: ChatMessage[];
  tools?: unknown;
  temperature?: number;
  maxTokens?: number;
  /** Per-request thinking-token cap (llama.cpp reasoning_budget_tokens). 0/undefined = no cap (never sent). */
  maxThinkingTokens?: number;
  /** "" = thinking off (sent as "none"), "low" | "medium" | "high" = on, undefined = server default */
  reasoningEffort?: string;
  abortController?: AbortController;
  onToken?: (text: string) => void;
  onReasoning?: (text: string) => void;
}

export interface ChatResult {
  content: string;
  reasoning: string;
  toolCalls: ToolCall[] | null;
  aborted: boolean;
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
  };
  if (request.temperature !== undefined) {
    body.temperature = request.temperature;
  }
  if (request.maxTokens !== undefined) {
    body.max_tokens = request.maxTokens;
  }
  if (request.maxThinkingTokens !== undefined && request.maxThinkingTokens > 0) {
    // llama.cpp per-request reasoning cap (the canonical field name; the
    // thinking_budget_tokens alias works on /v1/chat/completions too). Servers
    // that don't know the field ignore it. 0 means "no cap" here, so it is
    // never sent - llama.cpp treats 0 as "end thinking immediately".
    body.reasoning_budget_tokens = request.maxThinkingTokens;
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
      return { content: "", reasoning: "", toolCalls: null, aborted: true };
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

  const consumePayload = (payload: string): boolean => {
    if (payload === "[DONE]") {
      return true;
    }
    let parsed: { choices?: unknown };
    try {
      parsed = JSON.parse(payload);
    } catch {
      return false;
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
      if (request.onToken !== undefined) {
        request.onToken(deltaObj.content);
      }
    }
    const reasoningPiece = deltaObj.reasoning_content ?? deltaObj.reasoning;
    if (typeof reasoningPiece === "string" && reasoningPiece !== "") {
      reasoning += reasoningPiece;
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
  return { content, reasoning, toolCalls, aborted };
}

