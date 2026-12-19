// Markdown renderer for assistant answers (react-markdown + remark-gfm) with
// token-streaming helpers: closeOpenFences completes an unclosed ``` fence while
// streaming, and animate mode reveals text gradually.
import type { ReactNode } from "react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import highlight from "rehype-highlight";
import { CopyButton } from "./CopyButton";
import "highlight.js/styles/github-dark.css";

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
  const codeText = extractHastText(props.node).replace(/\n$/, "");
  const language = languageOf(props.node);
  const lines = codeText.split("\n");
  // Header label capitalizes the first letter ("javascript" -> "Javascript");
  // the raw value from the language-* class stays lowercase everywhere else.
  const displayLanguage = language.charAt(0).toUpperCase() + language.slice(1);

  return (
    <div className="thy-code">
      {/* Header bar: language label + line count + copy button (copies code
          only, not line numbers). The count mirrors the gutter exactly: it is
          the same `lines` array the gutter renders. */}
      <div className="thy-code-head">
        <span className="thy-code-lang">
          {displayLanguage} | {lines.length} Lines
        </span>
        <CopyButton text={codeText} className="thy-code-copy" iconClassName="size-3" ariaLabel="Copy code" />
      </div>

      {/* Code area: line-number gutter + highlighted code */}
      <div className="thy-code-layout">
        {/* Line numbers — visual only, never selectable or copied */}
        <div className="thy-code-gutter" aria-hidden="true">
          {lines.map((_, i) => (
            <span key={i} className="thy-code-line-num">
              {i + 1}
            </span>
          ))}
        </div>

        <pre className="thy-code-body">{props.children}</pre>
      </div>
    </div>
  );
}

// Every link in a chat reply opens in a new tab, matching the search-result
// links in the ToolCard, so the user's current chat is never navigated away.
// react-markdown passes the hast `node` prop through; we only forward href/title
// and let the .md-block :where(a) CSS style it as usual.
function ExternalLink(props: { href?: string; title?: string; children?: ReactNode }) {
  return (
    <a href={props.href} title={props.title} target="_blank" rel="noopener noreferrer">
      {props.children}
    </a>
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

function splitWords(value: string): unknown[] {
  const parts: unknown[] = [];
  for (const piece of value.split(/(\s+)/)) {
    if (piece === "") {
      continue;
    }
    if (/^\s+$/.test(piece)) {
      parts.push({ type: "text", value: piece });
    } else {
      parts.push({
        type: "element",
        tagName: "span",
        properties: { className: ["fade-word"] },
        children: [{ type: "text", value: piece }],
      });
    }
  }
  return parts;
}

function fadeChildren(node: unknown): void {
  const element = node as { tagName?: unknown; children?: unknown };
  const children = element.children;
  if (!Array.isArray(children)) {
    return;
  }
  const tagName = element.tagName;
  if (tagName === "pre" || tagName === "code") {
    return;
  }
  const next: unknown[] = [];
  for (const child of children) {
    if (typeof child === "string") {
      next.push(child);
      continue;
    }
    const childNode = child as { type?: unknown };
    if (childNode.type === "text") {
      const value = String((childNode as { value?: unknown }).value ?? "");
      for (const piece of splitWords(value)) {
        next.push(piece);
      }
    } else {
      next.push(child);
      fadeChildren(child);
    }
  }
  element.children = next;
}

function rehypeFadeWords() {
  return (tree: unknown) => {
    fadeChildren(tree);
  };
}

export function renderMarkdown(text: string, options?: { animate?: boolean }) {
  if (options != null && options.animate === true) {
    return Markdown({
      children: text,
      remarkPlugins: [gfm],
      rehypePlugins: [[highlight, { detect: true }], rehypeFadeWords],
      components: { pre: CodeBlock, a: ExternalLink },
    });
  }
  return Markdown({
    children: text,
    remarkPlugins: [gfm],
    rehypePlugins: [[highlight, { detect: true }]],
    components: { pre: CodeBlock, a: ExternalLink },
  });
}
