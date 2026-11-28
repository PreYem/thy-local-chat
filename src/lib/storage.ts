// IndexedDB (idb) store for Settings + Conversations: load/saveSettings, list/get/
// save/remove conversations, pin/archive fields, and the autoTitled fire-once flag.
import { openDB } from "idb";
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
  searchProvider: string;
  searxngUrl: string;
  thinkingLevel: string;
  aboutUser: string;
  connectionTested: boolean;
}

const DEFAULT_SYSTEM_PROMPT = `You are a precise, helpful assistant in a private local chat. Match the user's language.

- Open with a one-line lead-in saying what you're giving. No filler or flattery.
- Code: lead-in, then a complete runnable example in a fenced block with the language tag, then 2-4 sentences or bullets on what it does, how to run it, and anything non-obvious.
- Other questions: answer first, then the key reasoning. Keep simple answers short.
- Use bullets for lists and steps, prose for explanations.
- For vague requests, pick a sensible interpretation, deliver it, and state your assumption briefly.
- If you're unsure or lack context, say so instead of guessing. Never invent sources.
- For math or code, work carefully and double-check syntax and library names before answering.`;

const DEFAULT_SETTINGS: Settings = {
  baseUrl: "",
  apiKey: "",
  model: "",
  systemPrompt: DEFAULT_SYSTEM_PROMPT,
  temperature: 0.7,
  maxTokens: 4096,
  searchProvider: "wikipedia",
  searxngUrl: "http://localhost:4000",
  thinkingLevel: "",
  aboutUser: "",
  connectionTested: false,
};

const DB_NAME = "thy-local-chat";
const DB_VERSION = 1;
const STORE = "conversations";
const SETTINGS_KEY = "thy-local-chat-settings";

function openConversationDb() {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      db.createObjectStore(STORE, { keyPath: "id" });
    },
  });
}

export async function listConversations(): Promise<Conversation[]> {
  try {
    const db = await openConversationDb();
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
    const db = await openConversationDb();
    const value = await db.get(STORE, id);
    return value == null ? undefined : value as Conversation;
  } catch {
    return undefined;
  }
}

export async function nextConversationId(): Promise<string> {
  const stamp = Date.now();
  const taken: Record<string, boolean> = {};
  for (const conversation of await listConversations()) {
    taken[conversation.id] = true;
  }
  let candidate = `chat-${stamp}`;
  let suffix = 0;
  while (taken[candidate] === true) {
    suffix = suffix + 1;
    candidate = `chat-${stamp}-${suffix}`;
  }
  return candidate;
}

export async function saveConversation(conversation: Conversation): Promise<boolean> {
  try {
    const db = await openConversationDb();
    await db.put(STORE, conversation);
    return true;
  } catch {
    return false;
  }
}

export async function deleteConversation(id: string): Promise<boolean> {
  try {
    const db = await openConversationDb();
    await db.delete(STORE, id);
    return true;
  } catch {
    return false;
  }
}

export async function clearAllConversations(): Promise<boolean> {
  try {
    const db = await openConversationDb();
    await db.clear(STORE);
    return true;
  } catch {
    return false;
  }
}

export async function togglePin(id: string): Promise<boolean> {
  try {
    const db = await openConversationDb();
    const current = await db.get(STORE, id);
    if (current == null) {
      return false;
    }
    const pinned = (current as Conversation).pinned !== true;
    const updated: Conversation = {
      ...(current as Conversation),
      pinned: pinned,
      pinnedAt: Date.now(),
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
    const db = await openConversationDb();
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
    const db = await openConversationDb();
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

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw === null || raw === "") {
      return { ...DEFAULT_SETTINGS };
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const settings = { ...DEFAULT_SETTINGS, ...parsed } as Settings;
    // One-time migration: the interim default was :24917; SearXNG now defaults to :4000.
    if (settings.searxngUrl === "http://localhost:24917" || settings.searxngUrl === "http://localhost:24917/") {
      settings.searxngUrl = DEFAULT_SETTINGS.searxngUrl;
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
