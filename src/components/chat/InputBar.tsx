// Composer bar at the top of the chat: textarea + send button; while a stream
// runs it shows the LoaderPinwheel phase spinner (status/statusAt props, busy prop
// blocks sends) instead of the send button. Owns draft text state locally.
import { useState, useRef, useEffect } from "react";
import { ArrowUp, LoaderPinwheel } from "lucide-react";
import { pickModel } from "../../lib/llmClient";
import { ThinkingPicker } from "./ThinkingPicker";
import { loadSettings } from "../../lib/storage";

// Phones and tablets: no hardware Enter key to rely on, and no point in a shortcut hint.
const isTouch = (): boolean => window.matchMedia("(pointer: coarse)").matches;

// Cap the textarea at 30% of the viewport on small screens so the keyboard never leaves no room for the chat.
const maxTextareaHeight = (): number => Math.min(192, Math.round(window.innerHeight * 0.3));

const INPUT_ANIM_MS = 300;

function InputBar(props: {
  onSend: (text: string) => void;
  thinkingLevel: string;
  onThinking: (level: string) => void;
  busy?: boolean;
  status?: string;
  statusAt?: number;
  fresh?: boolean;
  animAt?: number;
  onboarding?: boolean;
}) {
  const [text, setText] = useState("");
  const [touch] = useState(isTouch);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const empty = text.trim() === "";
  const status = props.status ?? "";
  const working = props.busy === true;

  useEffect(() => {
    const node = textareaRef.current;
    if (node === null) {
      return;
    }
    node.style.height = "auto";
    node.style.height = `${Math.min(node.scrollHeight, maxTextareaHeight())}px`;
  }, [text]);

  if (props.onboarding === true) {
    return null;
  }

  const activeModel = pickModel(loadSettings().model);
  const animElapsed = Date.now() - (props.animAt === undefined ? 0 : props.animAt);
  const freshLift = props.fresh === true;
  const liftElapsed = animElapsed;

  const send = (): void => {
    if (empty || working) {
      return;
    }
    const node = textareaRef.current;
    node?.setAttribute("rows", "1");
    props.onSend(text);
    setText("");
    if (node !== null) {
      node.style.height = "auto";
      node.style.height = `${Math.min(node.scrollHeight, maxTextareaHeight())}px`;
    }
  };

  return (
    <div className={
      (freshLift ? "thy-input-fresh " : animElapsed < INPUT_ANIM_MS ? "thy-input-stow " : "") +
      `shrink-0 px-3 pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+0.75rem))] pt-2 ... sm:px-4 sm:pb-4 ...`
    } style={{ animationDelay: `-${Math.min(Math.max(liftElapsed, 0), INPUT_ANIM_MS)}ms` }}>
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-2 rounded-2xl border border-border bg-surface p-2.5 shadow-sm transition-colors focus-within:border-muted sm:p-3">
        <textarea
          ref={textareaRef}
          // text-base (16px) stops iOS Safari from zooming the page on focus.
          className="w-full resize-none bg-transparent px-1 py-1 text-base text-foreground placeholder:text-muted focus:outline-hidden"
          rows={1}
          // Auto-focusing on touch devices opens the keyboard immediately and hides the welcome screen.
          autoFocus={!touch}
          value={text}
          placeholder="Speak thy mind..."
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            // On touch keyboards Enter inserts a new line; the send button sends.
            if (touch) {
              return;
            }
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
            <span
              className="min-w-0 max-w-28 truncate rounded-md bg-hover px-2 py-1 sm:max-w-48"
              title={activeModel === "" ? "No model selected" : activeModel}
            >
              {activeModel === "" ? "No model selected" : activeModel}
            </span>
            <ThinkingPicker level={props.thinkingLevel} onSet={props.onThinking} />
          </div>

          {working && status !== "" ? (
            <span className="flex shrink-0 items-center gap-2 text-xs text-muted">
              <span
                aria-hidden="true"
                className="thy-spinner mr-1 shrink-0 inline-block size-3.5"
                style={{ animationDelay: `-${(Date.now() - (props.statusAt ?? 0)) % 900}ms` }}
              >
                <LoaderPinwheel className="size-3.5 text-muted" />
              </span>
              {status}
            </span>
          ) : (
            <button
              className="flex size-11 md:size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-primary text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-30"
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
      {touch ? null : <p className="mt-2 text-center text-xs text-muted">Enter to send · Shift+Enter for a new line</p>}
    </div>
  );
}

export { InputBar };
