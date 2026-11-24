export const TITLE_DIRECTIVE = "End your final reply with exactly one last line in the form 'TITLE: <up to 6 words that name this conversation>'. Never write the word TITLE anywhere else, and never explain that line.";

export function hideTitleLine(text: string): string {
  return text.replace(/(?:\r?\n)?[ \t]*TITLE\b[^]*$/i, "");
}

export function extractTitleLine(text: string): { stripped: string; title: string | null } {
  const match = /(?:\r?\n)?[ \t]*TITLE[ \t]*:[ \t]*(\S(?:[^]*?\S)?)[ \t]*(?:\r?\n[ \t]*)*$/i.exec(text);
  if (match === null) {
    return { stripped: text, title: null };
  }
  const stripped = text.slice(0, match.index);
  const compact = match[1].replace(/\s+/g, " ").trim();
  const title = compact.replace(/^["'\u201C\u201D\u2018\u2019]+/, "").replace(/["'\u201C\u201D\u2018\u2019]+$/, "").trim();
  if (title === "" || title.length > 48) {
    return { stripped: stripped, title: null };
  }
  return { stripped: stripped, title: title };
}
