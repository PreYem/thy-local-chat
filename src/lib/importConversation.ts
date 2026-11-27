// Import one conversation: conversationFrom validates unknown JSON into a Conversation
// (keeps autoTitled flag) and importConversationFile stores it under a fresh id.
import { getConversation, saveConversation } from "./storage";
import type { Conversation } from "./storage";
import type { ChatMessage } from "./llmClient";

export function conversationFrom(data: unknown): Conversation | null {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const id = (data as Conversation).id;
  const title = (data as Conversation).title;
  const createdAt = (data as Conversation).createdAt;
  const updatedAt = (data as Conversation).updatedAt;
  const messages = (data as Conversation).messages;
  if (typeof id !== "string" || id === "" || typeof title !== "string") {
    return null;
  }
  if (typeof createdAt !== "number" || typeof updatedAt !== "number" || !Array.isArray(messages)) {
    return null;
  }
  for (const entry of messages) {
    if (typeof entry !== "object" || entry === null) {
      return null;
    }
    if (typeof (entry as ChatMessage).role !== "string") {
      return null;
    }
  }
  const record: Conversation = {
    id: id,
    title: title,
    createdAt: createdAt,
    updatedAt: Date.now(),
    messages: messages as ChatMessage[],
  };
  const pinned = (data as Conversation).pinned;
  const pinnedAt = (data as Conversation).pinnedAt;
  const archived = (data as Conversation).archived;
  const archivedAt = (data as Conversation).archivedAt;
  if (pinned === true) {
    record.pinned = true;
    record.pinnedAt = typeof pinnedAt === "number" ? pinnedAt : Date.now();
  }
  if (archived === true) {
    record.archived = true;
    record.archivedAt = typeof archivedAt === "number" ? archivedAt : Date.now();
  }
  if ((data as Conversation).autoTitled === true) {
    record.autoTitled = true;
  }
  return record;
}

export async function importConversationFile(file: File): Promise<string> {
  if (!file.name.toLowerCase().endsWith(".json")) {
    return "That file isn't a .json file.";
  }
  const raw = await file.text();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return "That file isn't valid JSON.";
  }
  const record = conversationFrom(data);
  if (record === null) {
    return "That JSON isn't a full conversation (needs id, title, dates, messages).";
  }
  const existing = await getConversation(record.id);
  if (existing != null) {
    return "A conversation with this id already exists - it was not imported.";
  }
  const saved = await saveConversation(record);
  return saved ? "" : "Could not save the imported conversation.";
}
