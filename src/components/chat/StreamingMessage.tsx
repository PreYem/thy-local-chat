// The live streaming assistant message: collapsible reasoning box, smoothly
// animated markdown body (useSmoothText), and a LoaderPinwheel while waiting for
// the first token. canStop kept for layout parity; Stop itself lives elsewhere.
import { useEffect, useState } from "react";
import { Brain, ChevronDown, LoaderPinwheel } from "lucide-react";
import { closeOpenFences, renderMarkdown } from "./markdown";
import { useSmoothText } from "../../lib/useSmoothText";

export function StreamingMessage(props: { reasoning: string; content: string; canStop: boolean }) {
  const shown = useSmoothText(props.content, props.canStop);
  // Prefill: the request is sent, but no thinking or answer token has arrived yet.
  const waiting = props.reasoning === "" && shown === "";
  // Plan #27 item 2: keep the Thinking box open while reasoning tokens are still
  // arriving (during the thinking phase it is the only thing on screen), and let
  // it collapse as soon as answer content starts so the reply stays the focus.
  const thinkingPhase = props.reasoning !== "" && props.content === "";
  const [open, setOpen] = useState(thinkingPhase);

  useEffect(() => {
    setOpen(thinkingPhase);
  }, [thinkingPhase]);

  return (
    <div className="flex w-full flex-col gap-2">
      {props.reasoning !== "" ? (
        <details open={open} className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-muted">
          <summary className="flex w-fit cursor-pointer items-center gap-2 text-xs text-muted">
            <Brain className="size-4 shrink-0" />
            Thinking
            <ChevronDown className="ml-1 size-3" />
          </summary>
          <pre className="whitespace-pre-wrap wrap-break-word bg-transparent text-sm text-muted">{props.reasoning}</pre>
        </details>
      ) : null}
      {shown !== "" ? <div className="md-block">{renderMarkdown(closeOpenFences(shown), { animate: true })}</div> : null}
      {waiting ? (
        <LoaderPinwheel role="status" aria-label="Generating" className="size-5 animate-spin text-muted motion-reduce:animate-none" />
      ) : null}
    </div>
  );
}
