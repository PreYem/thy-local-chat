// One chat message bubble: role-styled markdown body, collapsible reasoning
// (<details>), copy + regenerate action buttons, and a token-accounting row
// (input/output tokens + generation speed) on assistant replies. Rendered per
// index by ChatArea.
import { Brain, ChevronDown, Repeat } from "lucide-react";
import { renderMarkdown } from "./markdown";
import { CopyButton } from "./CopyButton";
import type { TokenStats } from "../../lib/llmClient";

const actionButtonClass =
  "flex w-fit cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-muted transition-colors hover:bg-hover hover:text-foreground";

// Generation speed in tokens/sec. Prefer the server-reported rate (or the
// output/generation-time rate computed in chatRunner); fall back to
// outputTokens/seconds for older messages that stored only those three fields.
// Formatted compactly (whole number when fast, one decimal when slow).
function speedLabel(stats: TokenStats): string {
  const speed =
    stats.tokensPerSecond != null && stats.tokensPerSecond > 0 ? stats.tokensPerSecond : stats.seconds > 0 ? stats.outputTokens / stats.seconds : 0;
  if (speed <= 0) {
    return "0";
  }
  return speed >= 10 ? Math.round(speed).toLocaleString() : speed.toFixed(1);
}

// "~" only when a value is a client-side estimate (server sent no usage data).
function tilde(stats: TokenStats): string {
  return stats.estimated === true ? "~" : "";
}

function statsTooltip(stats: TokenStats): string {
  const t = tilde(stats);
  const lines = [`Input: ${t}${stats.inputTokens.toLocaleString()} tokens sent to the model.`];
  if (stats.breakdown != null) {
    lines.push(
      `  Split (approx): system ${t}${stats.breakdown.system.toLocaleString()}, history ${t}${stats.breakdown.history.toLocaleString()}, your message ${t}${stats.breakdown.userMessage.toLocaleString()}, tools ${t}${stats.breakdown.tools.toLocaleString()}.`,
    );
  }
  lines.push(`Output: ${t}${stats.outputTokens.toLocaleString()} tokens generated (answer + thinking).`);
  if (stats.multipleCalls === true) {
    lines.push("Totals span multiple model calls (search rounds + final answer).");
  }
  lines.push(`Speed: ${t}${speedLabel(stats)} tokens/sec during generation (prefill excluded).`);
  if (stats.estimated === true) {
    lines.push("Server sent no usage data - these are estimates (~4 chars/token).");
  }
  return lines.join("\n");
}

export function MessageRenderer(props: {
  role: string;
  content: string;
  reasoning: string;
  tokenStats?: TokenStats;
  onRegenerate?: () => void;
  // false for intermediate turns (the text that precedes a search) so they get no Copy/Regenerate row
  showActions?: boolean;
  // true while this user bubble is flashing blue (prompt-navigator click highlight).
  flash?: boolean;
}) {
  const { onRegenerate } = props;
  const showActions = props.showActions !== false;

  if (props.role === "user") {
    return (
      <div className="group flex w-full flex-col items-end gap-1">
        <div
          className={
            "w-fit max-w-[85%] rounded-2xl border border-border bg-surface px-4 py-2.5" +
            (props.flash === true ? " thy-prompt-flash" : "")
          }
        >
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
          <pre className="thy-thinking-body mt-2 whitespace-pre-wrap wrap-break-word bg-transparent font-sans text-sm text-muted">{props.reasoning}</pre>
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
          {/* {props.tokenStats != null ? (
            <span className="flex items-center gap-1.5 text-[10px] text-muted" title={statsTooltip(props.tokenStats)}>
              <span>
                {tilde(props.tokenStats)}
                {props.tokenStats.inputTokens.toLocaleString()} input
              </span>
              <span className="text-muted/60">·</span>
              <span>
                {tilde(props.tokenStats)}
                {props.tokenStats.outputTokens.toLocaleString()} output
              </span>
              <span className="text-muted/60">·</span>
              <span>
                {tilde(props.tokenStats)}
                {speedLabel(props.tokenStats)} token/s
              </span>
            </span>
          ) : null} */}
        </div>
      ) : null}
    </div>
  );
}
