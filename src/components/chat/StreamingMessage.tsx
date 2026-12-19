// The live streaming assistant message: collapsible reasoning box, smoothly
// animated markdown body (useSmoothText), and a LoaderPinwheel while waiting for
// the first token. canStop kept for layout parity; Stop itself lives elsewhere.
// The reasoning gets the SAME word-by-word reveal animation as the answer.
import { useEffect, useRef, useState } from "react";
import { Brain, ChevronDown, LoaderPinwheel } from "lucide-react";
import { closeOpenFences, renderMarkdown } from "./markdown";
import { useSmoothText } from "../../lib/useSmoothText";

export function StreamingMessage(props: { reasoning: string; content: string; canStop: boolean; chatId: string }) {
  const reasoningRef = useRef<HTMLPreElement | null>(null);
  // Keys include chatId so each chat's reveal state persists across switches
  const shown = useSmoothText(props.content, props.canStop, `${props.chatId}:content`);
  const shownReasoning = useSmoothText(props.reasoning, props.canStop, `${props.chatId}:reasoning`);
  // Prefill: the request is sent, but no thinking or answer token has arrived yet.
  const waiting = props.reasoning === "" && shown === "";
  // Plan #27 item 2: keep the Thinking box open while reasoning tokens are still
  // arriving (during the thinking phase it is the only thing on screen), and let
  // it collapse as soon as answer content starts so the reply stays the focus.
  const thinkingPhase = props.reasoning !== "" && props.content === "";
  const [open, setOpen] = useState(thinkingPhase);
  // While true, the thinking box is glued to its newest revealed text (like the
  // regular answer). Set false the moment the user scrolls away; true again when
  // they scroll back to the bottom.
  const [followThinking, setFollowThinking] = useState(true);

  useEffect(() => {
    setOpen(thinkingPhase);
  }, [thinkingPhase]);

  // Auto-scroll the thinking box AFTER React renders the new text, so
  // scrollHeight is fresh (reading it inside the reveal loop saw a stale height
  // and stopped following). Runs on every revealed chunk while the user follows.
  useEffect(() => {
    const el = reasoningRef.current;
    if (el == null || followThinking === false) {
      return;
    }
    el.scrollTop = el.scrollHeight;
  }, [shownReasoning, followThinking]);

  // User scroll intent: pinned to the bottom -> keep following; scrolled away ->
  // stop. Our own programmatic scroll lands at the bottom (gap ~0), so it keeps
  // followThinking true and never fights the user.
  const onThinkingScroll = (): void => {
    const el = reasoningRef.current;
    if (el == null) {
      return;
    }
    const gap = el.scrollHeight - el.scrollTop - el.clientHeight;
    setFollowThinking(gap <= 24);
  };

  return (
    <div className="flex w-full flex-col gap-2">
      {props.reasoning !== "" ? (
        <details open={open} className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted">
          <summary className="flex w-fit cursor-pointer items-center gap-2 text-xs text-muted">
            <Brain className="size-4 shrink-0" />
            Thinking
            <ChevronDown className="ml-1 size-3" />
          </summary>
          <pre
            ref={reasoningRef}
            onScroll={onThinkingScroll}
            className="thy-thinking-body whitespace-pre-wrap wrap-break-word bg-transparent text-sm text-muted"
          >
            {shownReasoning}
          </pre>
        </details>
      ) : null}
      {shown !== "" ? <div className="md-block">{renderMarkdown(closeOpenFences(shown), { animate: true })}</div> : null}
      {waiting ? (
        <LoaderPinwheel role="status" aria-label="Generating" className="size-5 animate-spin text-muted motion-reduce:animate-none" />
      ) : null}
    </div>
  );
}
