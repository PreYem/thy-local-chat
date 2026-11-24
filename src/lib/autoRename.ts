export const TITLE_DIRECTIVE = "End your final reply with exactly one last line in the form 'TITLE: <up to 6 words that name this conversation>'. Never write the word TITLE anywhere else, and never explain that line.";

const TITLE_LINE = /(?:^|\r?\n)[ \t]*(?:\*{1,2}|_{1,2}|`)?TITLE(?:`|_{1,2}|\*{1,2})?[ \t]*:[ \t]*([^\r\n]*)/gi;
const TITLE_STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "to", "of", "in", "on", "at", "for", "from", "with", "by", "as", "is", "are", "was", "were", "be", "will", "can",
  "this", "that", "it", "its", "you", "your", "i", "my", "we", "our", "how", "do", "does", "did", "should", "would", "could",
]);

function cleanTitle(raw: string): string | null {
  const compact = raw.replace(/[*_`]/g, " ").replace(/\s+/g, " ").trim();
  const title = compact.replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").trim();
  if (title === "" || title.length > 48) {
    return null;
  }
  return title;
}

function titleMatches(text: string): RegExpExecArray[] {
  const found: RegExpExecArray[] = [];
  TITLE_LINE.lastIndex = 0;
  let match = TITLE_LINE.exec(text);
  while (match !== null) {
    found.push(match);
    match = TITLE_LINE.exec(text);
  }
  return found;
}

export function hideTitleLine(text: string): string {
  TITLE_LINE.lastIndex = 0;
  const match = TITLE_LINE.exec(text);
  if (match === null) {
    return text;
  }
  return text.slice(0, match.index).replace(/[ \t]+$/, "");
}

export function extractTitleLine(text: string): { stripped: string; title: string | null } {
  const matches = titleMatches(text);
  if (matches.length === 0) {
    return { stripped: text, title: null };
  }
  let stripped = text;
  for (let index = matches.length - 1; index >= 0; index--) {
    const match = matches[index];
    stripped = stripped.slice(0, match.index) + stripped.slice(match.index + match[0].length);
  }
  stripped = stripped.replace(/^(?:\r?\n)+|(?:\r?\n)+$/g, "").replace(/(?:\r?\n){3,}/g, "\n\n");
  return { stripped: stripped, title: cleanTitle(matches[matches.length - 1][1]) };
}

export function fallbackTitle(text: string): string | null {
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    let cleaned = line.trim();
    if (cleaned === "" || cleaned.startsWith("```")) {
      continue;
    }
    let previous = "";
    while (previous !== cleaned) {
      previous = cleaned;
      cleaned = cleaned.replace(/^(?:[#>*-]+|\d+[.)])\s*/, "").trim();
    }
    cleaned = cleaned.replace(/[*_`]/g, "").replace(/^["'“”‘’]+|["'“”‘’]+$/g, "").replace(/\s+/g, " ").trim();
    if (cleaned === "" || /^(?:title|here(?:'s| are| is)?|there(?:'s| are)?|sure|certainly|of course|ok(?:ay)?|i'?ll|let'?s)\b/i.test(cleaned)) {
      continue;
    }
    const words = cleaned.split(" ");
    const contentWords = words.filter((word) => !TITLE_STOP_WORDS.has(word.toLowerCase().replace(/[^a-z]/g, "")));
    const picked = (contentWords.length > 0 ? contentWords : words).slice(0, 6).join(" ").replace(/[,;:.\-–—]+$/, "");
    if (picked === "") {
      continue;
    }
    return picked.length > 48 ? `${picked.slice(0, 45)}...` : picked;
  }
  return null;
}
