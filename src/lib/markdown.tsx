import Markdown from "react-markdown";
import gfm from "remark-gfm";
import highlight from "rehype-highlight";
import { Copy } from "lucide-react";
import "../../node_modules/highlight.js/styles/github-dark.min.css";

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

function CodeBlock(props: { children?: unknown; node?: unknown }) {
  const copy = () => {
    void navigator.clipboard.writeText(extractHastText(props.node).trim());
  };

  return (
    <div className="group relative w-full rounded-lg border border-border bg-surface my-2 overflow-hidden">
      <button
        className="sticky top-0 z-10 flex w-fit self-end cursor-pointer items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-xs text-muted hover:bg-hover"
        type="button"
        aria-label="Copy code"
        onClick={(event) => {
          event.stopPropagation();
          copy();
        }}
      >
        <Copy className="size-3.5" />
        Copy
      </button>
      <pre className="overflow-x-auto bg-transparent font-mono text-xs leading-relaxed px-3 py-2">
        {props.children}
      </pre>
    </div>
  );
}

export function renderMarkdown(text: string) {
  return Markdown({
    children: text,
    remarkPlugins: [gfm],
    rehypePlugins: [highlight],
    components: { pre: CodeBlock },
  });
}
