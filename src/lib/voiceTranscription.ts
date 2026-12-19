// Speech-to-text client for the voice-dictation feature (plan #30): POSTs a recorded
// WAV blob to an OpenAI-compatible /v1/audio/transcriptions endpoint (whisper.cpp
// server, OpenASR, vLLM, Handy's proposed Local API) and probes a server with a
// GET /models -> /health test. Dependency-free plain fetch, same style as llmClient.
export interface VoiceConfig {
  url: string;
  apiKey: string;
  /** Model id picked from the server's /models list; omitted when empty. */
  model: string;
}

export interface VoiceTestResult {
  ok: boolean;
  models: string[];
  hints: string[];
}

// Normalize a voice server URL WITHOUT touching the path: complete a bare
// "localhost:8080" into "http://localhost:8080" and drop trailing slashes. The LLM
// endpoint's normalizeBaseUrl auto-appends /v1 (the OpenAI chat convention), but
// voice servers vary - some live under /v1, some at the root - so the user decides
// the path by typing it. Nothing is ever added to the path here.
export function normalizeVoiceBaseUrl(input: string): string {
  let url = (input ?? "").trim();
  if (url === "") {
    return "";
  }
  if (/^https?:\/\//i.test(url) === false) {
    url = `http://${url}`;
  }
  while (url.endsWith("/")) {
    url = url.slice(0, url.length - 1);
  }
  return url;
}

function voiceHeaders(apiKey: string): Record<string, string> {
  const headers: Record<string, string> = {};
  if (apiKey !== "") {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }
  return headers;
}

// Failure hints for the voice server, mirroring connectionIssueHints' style.
function voiceHints(baseUrl: string): string[] {
  const hints = [
    `The voice server may not be running at ${baseUrl} (or the URL or port is wrong).`,
    "Local STT servers (whisper.cpp server, OpenASR, faster-whisper test server) allow cross-origin requests by default; if yours has a CORS switch, enable it.",
    "Your browser may have blocked access to the local network (Chrome sometimes asks permission to reach localhost - click Allow).",
  ];
  if (location.protocol === "https:") {
    hints.push("This page is https but the server address is http - the browser blocks that as mixed content (Safari is stricter).");
  }
  return hints;
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const text = await response.text();
    if (text === "") {
      return "";
    }
    try {
      const parsed = JSON.parse(text) as { error?: { message?: unknown } };
      if (typeof parsed.error?.message === "string") {
        return parsed.error.message;
      }
    } catch {
      // not JSON - fall back to the raw body
    }
    return text.slice(0, 200);
  } catch {
    return "";
  }
}

// Encode raw mono PCM samples as a 16-bit WAV blob. WAV is universally decodable
// (whisper.cpp, OpenASR, faster-whisper), unlike MediaRecorder's webm/opus output
// which whisper.cpp's miniaudio backend cannot always decode.
export function encodeWav(samples: Float32Array, sampleRate: number): Blob {
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const writeText = (offset: number, text: string): void => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };
  writeText(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeText(36, "data");
  view.setUint32(40, samples.length * 2, true);

  const pcm = new Uint8Array(samples.length * 2);
  const pcmView = new DataView(pcm.buffer);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    pcmView.setInt16(i * 2, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
  }
  return new Blob([header, pcm], { type: "audio/wav" });
}

// POST the recorded audio to the server and return the transcript text. Throws a
// friendly Error (server-message hint included) so the caller can toast it.
export async function transcribeAudio(blob: Blob, config: VoiceConfig): Promise<string> {
  const base = normalizeVoiceBaseUrl(config.url);
  if (base === "") {
    throw new Error("No voice server is configured - add one in Settings > Voice input.");
  }
  const form = new FormData();
  form.append("file", blob, "audio.wav");
  form.append("response_format", "json");
  if (config.model !== "") {
    form.append("model", config.model);
  }
  // No language is ever sent: the server auto-detects it per recording (plan #30
  // follow-up - the language field was removed from Settings for this reason).
  let response: Response;
  try {
    response = await fetch(`${base}/audio/transcriptions`, {
      method: "POST",
      headers: voiceHeaders(config.apiKey),
      body: form,
    });
  } catch {
    throw new Error("Could not reach the voice server - is it running?");
  }
  if (response.ok === false) {
    const detail = await readErrorMessage(response);
    throw new Error(`The voice server answered ${response.status}.${detail === "" ? "" : ` ${detail}`}`);
  }
  const body = (await response.text()).trim();
  // OpenAI contract: {"text": "..."}; some servers answer with the bare text.
  try {
    const parsed = JSON.parse(body) as { text?: unknown };
    if (typeof parsed.text === "string") {
      return parsed.text.trim();
    }
  } catch {
    // not JSON - fall through to the raw body
  }
  return body;
}

// Probe the voice server: GET /models (OpenAI-compatible + Handy proposal), falling
// back to GET /health. Never throws - reports ok/models/hints like testConnection.
export async function testVoiceConnection(url: string, apiKey: string): Promise<VoiceTestResult> {
  const base = normalizeVoiceBaseUrl(url);
  if (base === "") {
    return { ok: false, models: [], hints: ["Enter the voice server address first."] };
  }
  const headers = voiceHeaders(apiKey);
  let models: string[] = [];
  let sawOk = false;
  for (const path of ["/models", "/health"]) {
    try {
      const response = await fetch(`${base}${path}`, { headers });
      if (response.ok === false) {
        continue;
      }
      sawOk = true;
      if (path === "/models") {
        try {
          const parsed = JSON.parse(await response.text()) as { data?: unknown[] };
          if (Array.isArray(parsed.data) === true) {
            models = parsed.data
              .map((entry) => (typeof entry === "object" && entry !== null && typeof (entry as { id?: unknown }).id === "string" ? (entry as { id: string }).id : ""))
              .filter((id) => id !== "");
          }
        } catch {
          // not JSON - the probe still counts as a working server
        }
      }
      break;
    } catch {
      // network error - try the next path
    }
  }
  if (sawOk === true) {
    return { ok: true, models: models, hints: [] };
  }
  return { ok: false, models: [], hints: voiceHints(base) };
}

// Lightweight model-list fetch for the Settings dropdown: GET /models, parse the
// OpenAI-style data array. Never throws - returns [] when the server is
// unreachable, so the card can populate its <select> without any error handling.
export async function fetchVoiceModels(url: string, apiKey: string): Promise<string[]> {
  const base = normalizeVoiceBaseUrl(url);
  if (base === "") {
    return [];
  }
  try {
    const response = await fetch(`${base}/models`, { headers: voiceHeaders(apiKey) });
    if (response.ok === false) {
      return [];
    }
    const parsed = JSON.parse(await response.text()) as { data?: unknown[] };
    if (Array.isArray(parsed.data) === false) {
      return [];
    }
    return parsed.data
      .map((entry) => (typeof entry === "object" && entry !== null && typeof (entry as { id?: unknown }).id === "string" ? (entry as { id: string }).id : ""))
      .filter((id) => id !== "");
  } catch {
    return [];
  }
}