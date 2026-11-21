import Markdown from "react-markdown";
import gfm from "remark-gfm";
import highlight from "rehype-highlight";
import { CopyButton } from "../components/CopyButton";
import type { ReactNode } from "react";

function extractHastText(node: unknown): string {
  if (node === null || node === undefined) {
    return "";
  }
  const element = node as { type?: unknown; value?: unknown; children?: unknown; tagName?: unknown };
  if (element.type === "text") {
    return String(element.value ?? "");
  }
  if (element.type === "element" && element.tagName === "br") {
    return "\n";
  }
  const children = element.children;
  if (!Array.isArray(children)) {
    return "";
  }
  let out = "";
  for (const child of children) {
    out += extractHastText(child);
  }
  return out;
}

function languageOf(node: unknown): string {
  const pre = node as { children?: unknown } | null | undefined;
  const children = pre?.children;
  if (!Array.isArray(children)) {
    return "text";
  }
  for (const child of children) {
    const element = child as { tagName?: unknown; properties?: { className?: unknown } };
    if (element.tagName !== "code") {
      continue;
    }
    const classes = element.properties?.className;
    if (Array.isArray(classes)) {
      for (const name of classes) {
        if (typeof name === "string" && name.startsWith("language-")) {
          return name.slice("language-".length);
        }
      }
    }
  }
  return "text";
}

function CodeBlock(props: { children?: ReactNode; node?: unknown }) {
  const codeText = extractHastText(props.node).trim();
  const language = languageOf(props.node);

  return (
    <div className="relative my-3 w-full rounded-lg border border-border bg-surface">
      <div className="sticky top-0 z-10 flex items-center justify-between rounded-t-lg border-b border-border bg-surface px-3 py-1">
        <span className="text-xs text-muted">{language}</span>
        <CopyButton
          text={codeText}
          className="flex w-fit cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs text-muted transition-colors hover:bg-hover hover:text-foreground"
          ariaLabel="Copy code"
        />
      </div>
      <pre className="m-0 overflow-x-auto rounded-b-lg bg-transparent p-0 font-mono text-xs leading-relaxed">{props.children}</pre>
    </div>
  );
}

export function closeOpenFences(text: string): string {
  let working = text;
  if (working === "") {
    return working;
  }
  const lineStart = working.lastIndexOf("\n") + 1;
  const tail = working.slice(lineStart);
  const partial = /^(`{1,3}|~{1,3})[a-zA-Z0-9_+-]*$/.exec(tail);
  if (partial != null && partial[1].length < 3) {
    working += partial[1][0].repeat(3 - partial[1].length);
  }
  let fenceChar = "";
  for (const line of working.split("\n")) {
    if (fenceChar === "") {
      const open = /^ {0,3}(`{3,}|~{3,})/.exec(line);
      if (open != null) {
        fenceChar = open[1][0] === "`" ? "`" : "~";
      }
    } else if (new RegExp(`^ {0,3}${fenceChar}{3,}\\s*$`).test(line)) {
      fenceChar = "";
    }
  }
  if (fenceChar !== "") {
    const fence = fenceChar.repeat(3);
    working = working.endsWith("\n") ? `${working}${fence}\n` : `${working}\n${fence}\n`;
  }
  return working;
}

export function renderMarkdown(text: string) {
  return Markdown({
    children: text,
    remarkPlugins: [gfm],
    rehypePlugins: [highlight],
    components: { pre: CodeBlock },
  });
}
