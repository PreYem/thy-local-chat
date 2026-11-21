import { useState } from "react";
import { Brain, Check, ChevronDown, Copy, Repeat } from "lucide-react";
import { renderMarkdown } from "../lib/markdown";

const actionButtonClass =
  "flex w-fit cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs text-muted transition-colors hover:bg-hover hover:text-foreground";

function CopyButton(props: { text: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      className={actionButtonClass}
      type="button"
      aria-label="Copy message"
      onClick={() => {
        navigator.clipboard.writeText(props.text).then(
          () => {
            setCopied(true);
            setTimeout(() => {
              setCopied(false);
            }, 1500);
          },
          () => undefined,
        );
      }}
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

export function MessageRenderer(props: { role: string; content: string; reasoning: string; onRegenerate?: () => void }) {
  const { onRegenerate } = props;

  if (props.role === "user") {
    return (
      <div className="group flex w-full flex-col items-end gap-1">
        <div className="w-fit max-w-[85%] rounded-2xl border border-border bg-surface px-4 py-2.5">
          <pre className="whitespace-pre-wrap wrap-break-word bg-transparent font-sans text-sm text-foreground">{props.content}</pre>
        </div>
        <div className="flex items-center opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
          <CopyButton text={props.content} />
        </div>
      </div>
    );
  }

  return (
    <div className="group flex w-full flex-col gap-2">
      {props.reasoning !== "" ? (
        <details className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted">
          <summary className="flex w-fit cursor-pointer items-center gap-2 text-xs text-muted hover:text-foreground">
            <Brain className="size-4 shrink-0" />
            Thinking
            <ChevronDown className="size-3" />
          </summary>
          <pre className="mt-2 whitespace-pre-wrap wrap-break-word bg-transparent font-sans text-sm text-muted">{props.reasoning}</pre>
        </details>
      ) : null}

      {props.content !== "" ? <div className="md-block">{renderMarkdown(props.content)}</div> : null}

      <div className="flex items-center gap-1 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
        <CopyButton text={props.content} />
        {onRegenerate != null ? (
          <button className={actionButtonClass} type="button" aria-label="Regenerate" onClick={onRegenerate}>
            <Repeat className="size-3.5" />
            Regenerate
          </button>
        ) : null}
      </div>
    </div>
  );
}
