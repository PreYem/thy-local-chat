import { Brain, ChevronDown, Copy, Repeat } from "lucide-react";
import { renderMarkdown } from "../lib/markdown";

export function MessageRenderer(props: {
  role: string;
  content: string;
  reasoning: string;
  onRegenerate?: () => void;
}) {
  if (props.role === "user") {
    return (
      <div className="flex w-full justify-end gap-2">
        <div className="w-fit max-w-full rounded-xl border border-border bg-surface px-3 py-2">
          <pre className="whitespace-pre-wrap break-words bg-transparent text-sm text-foreground">
            {props.content}
          </pre>
        </div>
        <div className="flex justify-end text-xs text-muted">
          <button
            className="flex w-fit cursor-pointer items-center gap-1 rounded-md border border-transparent px-2 py-1 hover:bg-hover"
            type="button"
            aria-label="Copy message"
            onClick={() => {
              void navigator.clipboard.writeText(props.content);
            }}
          >
            <Copy className="size-3.5" />
            Copy
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2">
      {props.reasoning !== "" ? (
        <details className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted">
          <summary className="flex w-fit cursor-pointer items-center gap-2 text-xs text-muted">
            <Brain className="size-4 shrink-0" />
            Thinking
            <ChevronDown className="ml-1 size-3" />
          </summary>
          <pre className="whitespace-pre-wrap break-words bg-transparent text-sm text-muted">
            {props.reasoning}
          </pre>
        </details>
      ) : null}
      {props.content !== "" ? (
        <div className="md-block">
          {renderMarkdown(props.content)}
        </div>
      ) : null}
      <div className="flex justify-end gap-2 text-xs text-muted">
        <button
          className="flex w-fit cursor-pointer items-center gap-1 rounded-md border border-transparent px-2 py-1 hover:bg-hover"
          type="button"
          aria-label="Copy message"
          onClick={() => {
            void navigator.clipboard.writeText(props.content);
          }}
        >
          <Copy className="size-3.5" />
          Copy
        </button>
        {props.onRegenerate != null ? (
          <button
            className="flex w-fit cursor-pointer items-center gap-1 rounded-md border border-transparent px-2 py-1 hover:bg-hover"
            type="button"
            aria-label="Regenerate"
            onClick={() => {
              props.onRegenerate();
            }}
          >
            <Repeat className="size-3.5" />
            Regenerate
          </button>
        ) : null}
      </div>
    </div>
  );
}
