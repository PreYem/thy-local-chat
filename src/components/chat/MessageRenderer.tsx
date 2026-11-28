// One chat message bubble: role-styled markdown body, collapsible reasoning
// (<details>), copy + regenerate action buttons. Rendered per index by ChatArea.
import { Brain, ChevronDown, Repeat } from "lucide-react";
import { renderMarkdown } from "./markdown";
import { CopyButton } from "./CopyButton";

const actionButtonClass =
  "flex w-fit cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-muted transition-colors hover:bg-hover hover:text-foreground";

export function MessageRenderer(props: {
  role: string;
  content: string;
  reasoning: string;
  onRegenerate?: () => void;
  // false for intermediate turns (the text that precedes a search) so they get no Copy/Regenerate row
  showActions?: boolean;
}) {
  const { onRegenerate } = props;
  const showActions = props.showActions !== false;

  if (props.role === "user") {
    return (
      <div className="group flex w-full flex-col items-end gap-1">
        <div className="w-fit max-w-[85%] rounded-2xl border border-border bg-surface px-4 py-2.5">
          <pre className="whitespace-pre-wrap wrap-break-word bg-transparent font-sans text-sm text-foreground">{props.content}</pre>
        </div>
        <div className="thy-actions flex items-center">
          <CopyButton text={props.content} className={actionButtonClass} iconClassName="size-3" ariaLabel="Copy prompt" />
        </div>
      </div>
    );
  }

  // An assistant message with no text and no reasoning (e.g. the turn that only
  // triggered a search) has nothing to show, so it renders no bubble or buttons.
  if (props.content === "" && props.reasoning === "") {
    return null;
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

      {showActions && props.content !== "" ? (
        <div className="thy-actions flex items-center gap-1">
          <CopyButton text={props.content} className={actionButtonClass} iconClassName="size-3" />
          {onRegenerate != null ? (
            <button className={actionButtonClass} type="button" aria-label="Regenerate" onClick={onRegenerate}>
              <Repeat className="size-3" />
              Regenerate
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
