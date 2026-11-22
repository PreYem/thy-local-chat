import { useState, useRef, useEffect } from "react";
import { ArrowUp, Square } from "lucide-react";
import { pickModel } from "../lib/llmClient";
import { ThinkingPicker } from "./ThinkingPicker";
import { loadSettings } from "../lib/storage";

function InputBar(props: {
  onSend: (text: string) => void;
  thinkingLevel: string;
  onThinking: (level: string) => void;
  canStop?: boolean;
  onStop?: () => void;
  fresh?: boolean;
}) {
  const activeModel = pickModel(loadSettings().model);
  const [text, setText] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const empty = text.trim() === "";
  const stopping = props.canStop === true;

  useEffect(() => {
    const node = textareaRef.current;
    if (node === null) {
      return;
    }
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, 192)}px`;
  }, [text]);

  const send = (): void => {
    if (empty || stopping) {
      return;
    }
    const node = textareaRef.current;
    node?.setAttribute("rows", "1");
    props.onSend(text);
    setText("");
    if (node !== null) {
      node.style.height = "auto";
      node.style.height = `${Math.min(node.scrollHeight, 192)}px`;
    }
  };

  return (
    <div className={`shrink-0 px-4 pb-4 pt-2 transition-transform duration-350 ease-out ${props.fresh === true ? "thy-fresh-input" : ""}`}>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 rounded-2xl border border-border bg-surface p-3 shadow-sm transition-colors focus-within:border-muted">
        <textarea
          ref={textareaRef}
          className="max-h-48 w-full resize-none bg-transparent px-1 py-1 text-foreground placeholder:text-muted focus:outline-hidden"
          rows={1}
          autoFocus
          value={text}
          placeholder="Speak thy mind..."
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) {
              return;
            }
            if (event.nativeEvent.isComposing) {
              return;
            }
            event.preventDefault();
            send();
          }}
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 text-xs text-muted">
            <span className="max-w-48 truncate rounded-md bg-hover px-2 py-1" title={activeModel === "" ? "No model selected" : activeModel}>
              {activeModel === "" ? "No model selected" : activeModel}
            </span>
            <ThinkingPicker level={props.thinkingLevel} onSet={props.onThinking} />
          </div>

          {stopping ? (
            <button
              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-primary-foreground transition-opacity hover:opacity-90"
              type="button"
              aria-label="Stop generating"
              onClick={() => props.onStop?.()}
            >
              <Square className="size-4 fill-current" />
            </button>
          ) : (
            <button
              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30"
              type="button"
              aria-label="Send"
              disabled={empty}
              onClick={send}
            >
              <ArrowUp className="size-5" />
            </button>
          )}
        </div>
      </div>
      <p className="mt-2 text-center text-xs text-muted">Enter to send · Shift+Enter for a new line</p>
    </div>
  );
}

export { InputBar };
