// Conversation export: safeName (filesystem-safe title) and conversationToMarkdown
// rendering messages as a single .md document for download.
import type { ChatMessage } from "./llmClient";
import type { Conversation } from "./storage";

export function safeName(title: string): string {
  const safeTitle = title.replace(/[\\/:*?"<>|#\s]+/g, "-").replace(/^-+|-+$/g, "");
  return safeTitle === "" ? "conversation" : safeTitle;
}

export function conversationToMarkdown(title: string, messages: ChatMessage[]): string {
  const lines: string[] = [`# ${title}`, "", `Exported from Thy Local Chat on ${new Date().toISOString()}`, ""];
  for (const message of messages) {
    const role = message.role ?? "";
    const content = message.content ?? "";
    const reasoning = message.reasoning ?? "";
    if (role === "user") {
      lines.push("## User", "", content, "");
    } else if (role === "assistant") {
      lines.push("## Assistant", "");
      if (reasoning !== "") {
        lines.push("> Thinking:", ...reasoning.split("\n").map((line) => `> ${line}`), "");
      }
      lines.push(content, "");
    } else if (role === "tool") {
      lines.push("### Web search result", "", content, "");
    } else if (role === "system") {
      lines.push("> System prompt:", ...content.split("\n").map((line) => `> ${line}`), "");
    }
  }
  return lines.join("\n");
}

export function downloadMarkdown(title: string, markdown: string): void {
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${safeName(title)}.md`;
  anchor.click();
  window.setTimeout(() => void URL.revokeObjectURL(url), 3000);
}

export function downloadConversation(record: Conversation): void {
  const json = JSON.stringify(record, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${safeName(record.title)}.json`;
  anchor.click();
  window.setTimeout(() => void URL.revokeObjectURL(url), 3000);
}
