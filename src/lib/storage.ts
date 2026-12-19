// IndexedDB (idb) store for Settings + Conversations: load/save/resetSettings, list/get/
// save/remove conversations, pin/archive fields, and the autoTitled fire-once flag.
// Also builds the final system prompt (user prompt + live date/time) per request.
import { openDB } from "idb";
import type { IDBPDatabase } from "idb";
import type { ChatMessage } from "./llmClient";

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
  pinned?: boolean;
  pinnedAt?: number;
  archived?: boolean;
  archivedAt?: number;
  autoTitled?: boolean;
}

export interface Settings {
  baseUrl: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  /** Approximate input/context budget per request; older turns are trimmed to fit. 0 = no trim. */
  maxInputTokens: number;
  searchProvider: string;
  searxngUrl: string;
  thinkingLevel: string;
  aboutUser: string;
  connectionTested: boolean;
  /** Speech-to-text server base URL (OpenAI-compatible /audio/transcriptions). Empty = the composer's mic button is hidden. */
  voiceUrl: string;
  voiceApiKey: string;
  /** Model id picked from the server's /models list; some servers require it, others ignore it. */
  voiceModel: string;
}

const DEFAULT_SYSTEM_PROMPT = `You are a precise, helpful assistant in a private local chat. Match the user's language.

- Open with a one-line lead-in saying what you're giving. No filler or flattery.
- Code: lead-in, then a complete runnable example in a fenced block with the language tag, then 2-4 sentences or bullets on what it does, how to run it, and anything non-obvious.
- Other questions: answer first, then the key reasoning. Keep simple answers short.
- Use bullets for lists and steps, prose for explanations.
- For vague requests, pick a sensible interpretation, deliver it, and state your assumption briefly.
- If you're unsure or lack context, say so instead of guessing. Never invent sources.
- For math or code, work carefully and double-check syntax and library names before answering.

When you search the web:
- Call the search tool immediately. Write no text before it.
- Start the answer with the answer itself, not "according to my search".
- Cite by turning a short source name into a markdown link right after the claim, like ([Fortune](url)). Copy each url exactly from the results. Never invent a url.
- For prices and news, say the source's date and compare it with the current date. If sources disagree or are old, say so and give the range.
- If the results don't answer the question, say so instead of guessing.`;

// First-draft "About you" text: shipped as the default so the field is never
// blank, mirroring the system prompt. Users edit or clear it as they like.
const DEFAULT_ABOUT_USER = `I'm the user of this private local chat. I prefer direct, practical answers with working code examples and short explanations. Keep filler to a minimum, and match the language I write in.`;

const DEFAULT_SETTINGS: Settings = {
  baseUrl: "",
  apiKey: "",
  model: "",
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  temperature: 0.7,
  maxTokens: 12000,
  maxInputTokens: 32000,
  searchProvider: "off",
  searxngUrl: "http://localhost:4000",
  thinkingLevel: "",
  aboutUser: DEFAULT_ABOUT_USER,
  connectionTested: false,
  voiceUrl: "",
  voiceApiKey: "",
  voiceModel: "",
};

const DB_NAME = "thy-local-chat";
const DB_VERSION = 1;
const STORE = "conversations";
const SETTINGS_KEY = "thy-local-chat-settings";

// Open the database once and reuse it. If opening fails, forget the failed
// promise so the next call can try again.
let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (dbPromise === null) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (db.objectStoreNames.contains(STORE) === false) {
          db.createObjectStore(STORE, { keyPath: "id" });
        }
      },
    }).catch((error: unknown) => {
      dbPromise = null;
      throw error;
    });
  }

  return dbPromise;
}

export async function listConversations(): Promise<Conversation[]> {
  try {
    const db = await getDb();
    const all = await db.getAll(STORE);
    const values: Conversation[] = [];
    for (const entry of all) {
      if (entry !== undefined && typeof entry === "object") {
        values.push(entry as Conversation);
      }
    }
    values.sort((a, b) => b.updatedAt - a.updatedAt);
    return values;
  } catch {
    return [];
  }
}

export async function getConversation(id: string): Promise<Conversation | undefined> {
  try {
    const db = await getDb();
    const value = await db.get(STORE, id);
    return value == null ? undefined : (value as Conversation);
  } catch {
    return undefined;
  }
}

// Checks only the one key it wants instead of loading every conversation.
export async function nextConversationId(): Promise<string> {
  const stamp = Date.now();
  let candidate = `chat-${stamp}`;
  let suffix = 0;

  try {
    const db = await getDb();
    while ((await db.get(STORE, candidate)) !== undefined) {
      suffix = suffix + 1;
      candidate = `chat-${stamp}-${suffix}`;
    }
  } catch {
    candidate = `chat-${stamp}-${Math.floor(Math.random() * 1_000_000)}`;
  }

  return candidate;
}

export async function saveConversation(conversation: Conversation): Promise<boolean> {
  try {
    const db = await getDb();
    await db.put(STORE, conversation);
    return true;
  } catch {
    return false;
  }
}

export async function deleteConversation(id: string): Promise<boolean> {
  try {
    const db = await getDb();
    await db.delete(STORE, id);
    return true;
  } catch {
    return false;
  }
}

export async function clearAllConversations(): Promise<boolean> {
  try {
    const db = await getDb();
    await db.clear(STORE);
    return true;
  } catch {
    return false;
  }
}

export async function togglePin(id: string): Promise<boolean> {
  try {
    const db = await getDb();
    const current = await db.get(STORE, id);
    if (current == null) {
      return false;
    }
    const pinned = (current as Conversation).pinned !== true;
    const updated: Conversation = {
      ...(current as Conversation),
      pinned: pinned,
      // Only stamp the time when pinning, matching how toggleArchive works.
      pinnedAt: pinned ? Date.now() : undefined,
    };
    if (pinned === true) {
      updated.archived = undefined;
      updated.archivedAt = undefined;
    }
    await db.put(STORE, updated);
    return true;
  } catch {
    return false;
  }
}

export async function toggleArchive(id: string): Promise<boolean> {
  try {
    const db = await getDb();
    const current = await db.get(STORE, id);
    if (current == null) {
      return false;
    }
    const archived = (current as Conversation).archived !== true;
    const updated: Conversation = {
      ...(current as Conversation),
      archived: archived,
      archivedAt: archived ? Date.now() : undefined,
    };
    if (archived === true) {
      updated.pinned = undefined;
      updated.pinnedAt = undefined;
    }
    await db.put(STORE, updated);
    return true;
  } catch {
    return false;
  }
}

export async function renameConversation(id: string, title: string): Promise<boolean> {
  try {
    const db = await getDb();
    const current = await db.get(STORE, id);
    if (current == null) {
      return false;
    }
    const updated: Conversation = {
      ...(current as Conversation),
      title: title,
      autoTitled: true,
    };
    await db.put(STORE, updated);
    return true;
  } catch {
    return false;
  }
}

// Keep only known keys whose value has the right type, so a hand-edited or
// corrupted entry can't put a string where a number belongs.
function assignSetting<K extends keyof Settings>(target: Settings, key: K, value: unknown): void {
  target[key] = value as Settings[K];
}

function sanitizeSettings(parsed: Record<string, unknown>): Settings {
  const result: Settings = { ...DEFAULT_SETTINGS };

  for (const key of Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[]) {
    const value = parsed[key];
    const expected = typeof DEFAULT_SETTINGS[key];

    if (typeof value !== expected) {
      continue;
    }

    if (typeof value === "number" && Number.isFinite(value) === false) {
      continue;
    }

    assignSetting(result, key, value);
  }

  return result;
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw === null || raw === "") {
      return { ...DEFAULT_SETTINGS };
    }
    const parsed = JSON.parse(raw);
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ...DEFAULT_SETTINGS };
    }
    const settings = sanitizeSettings(parsed as Record<string, unknown>);
    // One-time migration: the interim default was :24917; SearXNG now defaults to :4000.
    if (settings.searxngUrl === "http://localhost:24917" || settings.searxngUrl === "http://localhost:24917/") {
      settings.searxngUrl = DEFAULT_SETTINGS.searxngUrl;
    }
    // One-time migration (2026-12-19): the About-you draft and the larger token
    // defaults arrived after earlier releases. Existing installs still sitting on
    // the old values (empty About-you, 4096/8192 tokens) get the new defaults
    // once; afterwards intentional edits - including a deliberately empty
    // About-you - are respected forever.
    if (localStorage.getItem("thy-local-chat-defaults-2026-12") === null) {
      if (settings.aboutUser === "") {
        settings.aboutUser = DEFAULT_ABOUT_USER;
      }
      if (settings.maxTokens === 4096) {
        settings.maxTokens = DEFAULT_SETTINGS.maxTokens;
      }
      if (settings.maxInputTokens === 8192) {
        settings.maxInputTokens = DEFAULT_SETTINGS.maxInputTokens;
      }
      localStorage.setItem("thy-local-chat-defaults-2026-12", "1");
    }
    return settings;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): boolean {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}

// Wipes the saved settings entirely (back to DEFAULT_SETTINGS on next load);
// used by the Danger zone "Complete reset" action.
export function resetSettings(): boolean {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    return true;
  } catch {
    return false;
  }
}

// A language model has no clock, so it can't know the date unless the app tells
// it. Call this per request, never store it: a saved copy would go stale.
export function currentDateTimeLine(now: Date = new Date()): string {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const text = new Intl.DateTimeFormat("en-US", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: timeZone,
  }).format(now);

  return `Current date and time: ${text} (${timeZone}).`;
}

// Final system message for one request: the user's editable prompt plus the
// live date. Use this wherever the messages array is built.
const SEARCH_OFF_NOTICE = ` Web search is currently turned off, so you cannot look anything up and have no live data. 
Ignore any instructions above about searching the web.
If the user asks for current or changing information (prices, news, scores, weather, recent events, anything after your training data), 
do not guess and do not pretend you searched. Say you can't check live information right now, 
and tell them they can turn on web search in Settings > Web search. You may still share stable knowledge from memory, labeled as such.
Do not bring up web search when the question doesn't need it.`;

export function buildSystemPrompt(settings: Settings, now: Date = new Date()): string {
  const base = settings.systemPrompt.trimEnd();
  const dateBlock = `${currentDateTimeLine(now)} Use it for questions about today's date or the time, and to judge how old a source or result is.`;
  const parts: string[] = [];

  if (base !== "") {
    parts.push(base);
  }

  parts.push(dateBlock);

  if (settings.searchProvider === "off") {
    parts.push(SEARCH_OFF_NOTICE);
  }

  return parts.join("\n\n");
}

