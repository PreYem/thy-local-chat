export interface ToolCall {
  id: string;
  type: string;
  function: {
    name: string;
    arguments: string;
  };
}

export interface ChatMessage {
  role: string;
  content?: string;
  tool_calls?: ToolCall[];
  tool_call_id?: string;
  reasoning?: string;
}

export function normalizeBaseUrl(input: string): string {
  let url = (input ?? "").trim();
  while (url.endsWith("/")) {
    url = url.slice(0, url.length - 1);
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
  const raw: unknown = Array.isArray(data) ? data : (data as { data?: unknown }).data ?? [];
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

export async function chatStream(request: ChatRequest): Promise<ChatResult> {
  const url = `${normalizeBaseUrl(request.baseUrl)}/chat/completions`;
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
  if (request.tools !== undefined) {
    body.tools = request.tools;
  }
  if (request.reasoningEffort !== undefined && request.reasoningEffort !== "") {
    body.reasoning_effort = request.reasoningEffort;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: buildHeaders(request.apiKey ?? ""),
      body: JSON.stringify(body),
    });
  } catch (error) {
    if (request.abortController?.aborted === true) {
      return { content: "", reasoning: "", toolCalls: null, aborted: true };
    }
    throw error;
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
  let streamDone = false;
  let finished = false;
  const toolCallsByIdx: Record<number, ToolCall> = {};
  let nextIndex = 0;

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
        const index = typeof fragment.index === "number" ? fragment.index : nextIndex++;
        const call: ToolCall = toolCallsByIdx[index] ?? {
          id: "",
          type: "function",
          function: { name: "", arguments: "" },
        };
        if (typeof fragment.id === "string" && fragment.id !== "") {
          call.id = fragment.id;
        }
        const fn = fragment.function as { name?: unknown; arguments?: unknown };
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
      if (request.abortController?.aborted === true) {
        aborted = true;
        break;
      }
    }
    const tail = buffer.trim();
    if (tail.startsWith("data:")) {
      consumePayload(tail.slice(5).trim());
    }
  } catch (error) {
    const name = typeof error === "object" && error !== null ? error.name : "";
    if (name === "AbortError" || request.abortController?.aborted === true) {
      aborted = true;
    } else {
      throw error;
    }
  }

  let toolCalls: ToolCall[] | null = null;
  const indices = Object.keys(toolCallsByIdx).map((key) => Number(key)).sort();
  if (indices.length > 0) {
    toolCalls = indices.map((index) => toolCallsByIdx[index]);
  }
  return { content, reasoning, toolCalls, aborted };
}
