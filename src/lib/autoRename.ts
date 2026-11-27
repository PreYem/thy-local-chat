// Chat auto-title engine: TITLE_DIRECTIVE given to the model, regex extraction of
// the "TITLE:" line (case-insensitive, end-anchored, markdown-tolerant), cleanTitle
// validation (rejects code-ish/stopword titles, trims to <=6 words), fallbackTitle
// from prose with ```-fence awareness, initialTitle prompt placeholder, and requestTitle
// as one dedicated tiny chatStream call when the inline attempt finds nothing.
import { chatStream } from "./llmClient";
import type { ChatMessage } from "./llmClient";

export const TITLE_DIRECTIVE =
  "After your answer, add one final line in the form: TITLE: followed by 2 to 6 plain words naming this conversation. No brackets, no quotes, no code. Do not use the word TITLE anywhere else.";

// Only the LAST line of the reply counts (the directive says "end your reply with").
// Tolerates markdown (**TITLE:**), quote/list markers (> or -), any case, ":" "：" or "=".
const TITLE_LINE_END = /(?:^|\n)[ \t>*_`-]*title[*_`]*[ \t]*[:：=][ \t]*[*_`]*([^\n]+?)\s*$/i;

// The model glued the title onto the end of a prose line ("... hope that helps! TITLE: x").
// Uppercase only, to avoid false hits on normal sentences.
const TITLE_INLINE_END = /[ \t]TITLE[*_`]*:[ \t]*([^\n]+?)\s*$/;

const TITLE_STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "to",
  "of",
  "in",
  "on",
  "at",
  "for",
  "from",
  "with",
  "by",
  "as",
  "is",
  "are",
  "was",
  "were",
  "be",
  "will",
  "can",
  "this",
  "that",
  "it",
  "its",
  "you",
  "your",
  "i",
  "my",
  "we",
  "our",
  "how",
  "do",
  "does",
  "did",
  "should",
  "would",
  "could",
]);

// Used by fallbackTitle to skip lines that are code or comments.
const CODE_LIKE_LINE = /^(?:\/\/|\/\*|--|;|<|#!|==+\s*(?:BEGIN|END))/;

// Used by cleanTitle. No "<" here: models often wrap the title in <angle brackets>.
const TITLE_BAD_START = /^(?:\/\/|\/\*|--|;|#!)/;

function cleanTitle(raw: string): string | null {
  let title = raw.replace(/[*_`]/g, " ").replace(/\s+/g, " ").trim();
  title = title
    .replace(/^[<\[(]+|[>\])]+$/g, "")
    .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
    .trim();
  if (title === "" || TITLE_BAD_START.test(title) || /^up to \d+ plain words/i.test(title)) {
    return null;
  }
  const words = title.split(" ");
  if (words.length > 8) {
    title = words.slice(0, 6).join(" ");
  }
  if (title.length > 60) {
    // Truncate at a word boundary instead of rejecting the whole title.
    title = title.slice(0, 60).replace(/\s+\S*$/, "");
  }
  return title === "" ? null : title;
}

export function extractTitleLine(text: string): { stripped: string; title: string | null } {
  const match = TITLE_LINE_END.exec(text) ?? TITLE_INLINE_END.exec(text);
  if (match === null) {
    return { stripped: text, title: null };
  }
  return {
    stripped: text.slice(0, match.index).replace(/\s+$/, ""),
    title: cleanTitle(match[1]),
  };
}

// Used while streaming: hides the trailing TITLE line from the visible text.
export function hideTitleLine(text: string): string {
  return extractTitleLine(text).stripped;
}

export function fallbackTitle(text: string): string | null {
  const lines = text.split(/\r?\n/);
  let inFence = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence || trimmed === "" || CODE_LIKE_LINE.test(trimmed)) {
      continue;
    }
    let cleaned = trimmed;
    let previous = "";
    while (previous !== cleaned) {
      previous = cleaned;
      cleaned = cleaned.replace(/^(?:[#>*-]+|\d+[.)])\s*/, "").trim();
    }
    cleaned = cleaned
      .replace(/[*_`]/g, "")
      .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (
      cleaned === "" ||
      /^(?:title|here(?:'s| are| is)?|there(?:'s| are)?|sure|certainly|of course|ok(?:ay)?|i'?ll|let'?s|great|absolutely|alright|hello|hi|hey|thanks?|thank|good|sorry)\b/i.test(
        cleaned,
      )
    ) {
      continue;
    }
    const words = cleaned.split(" ");
    const contentWords = words.filter((word) => !TITLE_STOP_WORDS.has(word.toLowerCase().replace(/[^a-z]/g, "")));
    const picked = (contentWords.length > 0 ? contentWords : words)
      .slice(0, 6)
      .join(" ")
      .replace(/[,;:.\-–—]+$/, "");
    if (picked === "") {
      continue;
    }
    return picked.length > 48 ? picked.slice(0, 48).trim() : picked;
  }
  return null;
}

// Short placeholder name for a brand-new conversation, built from the user's first prompt.
// Use it wherever the conversation is first created (instead of storing the full prompt).
export function initialTitle(prompt: string, maxLength = 40): string {
  const firstLine = prompt.split(/\r?\n/).find((line) => line.trim() !== "") ?? "";
  const compact = firstLine.replace(/\s+/g, " ").trim();
  if (compact === "") {
    return "New chat";
  }
  if (compact.length <= maxLength) {
    return compact;
  }
  const cut = compact
    .slice(0, maxLength)
    .replace(/\s+\S*$/, "")
    .trim();
  return (cut === "" ? compact.slice(0, maxLength) : cut) + "…";
}

// ---------------------------------------------------------------------------
// Dedicated naming request (used when the inline TITLE line is missing).
// ---------------------------------------------------------------------------

// Chatty openers that mean the model "talked" instead of naming.
const NOT_A_TITLE =
  /^(?:okay|ok|sure|certainly|alright|hmm|here(?:'s| is| are)?|the user|user (?:is|wants|asks|asked)|let me|let's|i(?:'ll| need| will| am)|we need|thinking|first,?)\b/i;

// Turns raw model output from the naming request into a clean title, or null.
export function cleanGeneratedTitle(raw: string): string | null {
  const withoutThinking = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/<think>[\s\S]*$/i, "");
  const firstLine =
    withoutThinking
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line !== "") ?? "";
  const unlabeled = firstLine.replace(/^(?:title|name|conversation(?: name)?)\s*[:：=-]\s*/i, "");
  const title = cleanTitle(unlabeled);
  if (title === null) {
    return null;
  }
  const finalTitle = title.replace(/[.!?,;:]+$/, "").trim();
  if (finalTitle === "" || NOT_A_TITLE.test(finalTitle)) {
    return null;
  }
  return finalTitle;
}

// Code blocks make poor naming context, so drop them.
function proseOnly(text: string): string {
  return text
    .replace(/```[\s\S]*?(?:```|$)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const NAMER_SYSTEM =
  "You name conversations. Reply with ONLY a name of 2 to 6 plain words. No punctuation, no quotes, no explanation. Do not think or reason step by step. Give the name directly, with no internal reasoning at all.";

const NAMER_EXAMPLES: ChatMessage[] = [
  {
    role: "user",
    content: "User message: How do I reset my home router?\nAssistant reply: Unplug the router, wait thirty seconds, then plug it back in.",
  },
  { role: "assistant", content: "Resetting a home router" },
  {
    role: "user",
    content: "User message: write a haiku about autumn leaves\nAssistant reply: Crimson leaves drift down, whispering to the cold ground.",
  },
  { role: "assistant", content: "Autumn leaves haiku" },
  {
    role: "user",
    content:
      "User message: why is my script so slow when it reads big files\nAssistant reply: Reading the whole file into memory at once is the usual cause.",
  },
  { role: "assistant", content: "Slow big file reading" },
];

export async function requestTitle(baseUrl: string, apiKey: string, model: string, userText: string, assistantText: string): Promise<string | null> {
  const context = `User message: ${userText.slice(0, 300)}\nAssistant reply: ${proseOnly(assistantText).slice(0, 200)}`;
  try {
    const result = await chatStream({
      baseUrl: baseUrl,
      apiKey: apiKey,
      model: model,
      messages: [{ role: "system", content: NAMER_SYSTEM }, ...NAMER_EXAMPLES, { role: "user", content: context }],
      temperature: 0,
      maxTokens: 24,
      reasoningEffort: "",
    });
    const title = cleanGeneratedTitle(result.content);
    console.debug("[title:request]", { raw: result.content, title: title });
    return title;
  } catch (error) {
    return null;
  }
}
