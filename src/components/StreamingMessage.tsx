import { Brain, ChevronDown, SquareStop } from "lucide-react";
import { closeOpenFences, renderMarkdown } from "../lib/markdown";
import { useSmoothText } from "../lib/useSmoothText";

export function StreamingMessage(props: {
  reasoning: string;
  content: string;
  canStop: boolean;
  onStop: () => void;
}) {
  const shown = useSmoothText(props.content, props.canStop);
  return (
    <div className="flex w-full flex-col gap-2">
      {props.reasoning !== "" ? (
        <details className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted">
          <summary className="flex w-fit cursor-pointer items-center gap-2 text-xs text-muted">
            <Brain className="size-4 shrink-0" />
            Thinking
            <ChevronDown className="ml-1 size-3" />
          </summary>
          <pre className="whitespace-pre-wrap wrap-break-word bg-transparent text-sm text-muted">
            {props.reasoning}
          </pre>
        </details>
      ) : null}
      {shown !== "" ? (
        <div className="md-block">{renderMarkdown(closeOpenFences(shown), { animate: true })}</div>
      ) : null}
      {props.canStop ? (
        <button
          className="flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1 text-xs text-muted hover:bg-hover"
          type="button"
          aria-label="Stop"
          onClick={() => {
            props.onStop();
          }}
        >
          <SquareStop className="size-4" />
          Stop
        </button>
      ) : null}
    </div>
  );
}
