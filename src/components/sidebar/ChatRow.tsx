import { useEffect, useRef, useState } from "react";
import { MessageSquareText, Pin, MoreHorizontal, Archive, Dot, Loader } from "lucide-react";
import type { Conversation } from "../../lib/storage";

const TYPE_DELAY_MS = 300;
const FRESH_MS = 2000;
const SPIN_MS = 900;

function ChatRow(props: {
  conversation: Conversation;
  kind: "pinned" | "regular" | "archived";
  active: boolean;
  targeted: boolean;
  touch: boolean;
  typingAt: number;
  generatingAt: number;
  onOpen: () => void;
  onPin: () => void;
  onOpenMenu: (row: HTMLElement) => void;
}) {
  const title = props.conversation.title;
  const DISPLAY_MAX = 40;
  const displayTitle = title.length > DISPLAY_MAX ? `${title.slice(0, DISPLAY_MAX).trimEnd()}...` : title;

  const reduceMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isFresh = (): boolean => props.typingAt > 0 && Date.now() - props.typingAt < FRESH_MS;

  // null = show the full title, number = characters typed so far
  const [count, setCount] = useState<number | null>(() => (!reduceMotion && isFresh() && title.length > 0 ? 0 : null));
  const timerRef = useRef<number | null>(null);
  const startedForRef = useRef<string | null>(null);

  const stopTimer = (): void => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  // Start the animation once per title change, using our own clock.
  useEffect(() => {
    if (reduceMotion || title.length === 0 || !isFresh()) {
      return;
    }
    if (startedForRef.current === title) {
      return;
    }
    startedForRef.current = title;
    stopTimer();
    const perChar = Math.max(25, Math.min(55, 1800 / Math.max(1, displayTitle.length)));
    const start = Date.now();
    setCount(0);
    timerRef.current = window.setInterval(() => {
      const typed = Math.floor((Date.now() - start - TYPE_DELAY_MS) / perChar);
      if (typed >= displayTitle.length) {
        stopTimer();
        setCount(null);
      } else {
        setCount(Math.max(0, typed));
      }
    }, 30);
  }, [title, props.typingAt]);

  // Clean up on unmount (also resets the guard so StrictMode re-runs work).
  useEffect(() => {
    return () => {
      stopTimer();
      startedForRef.current = null;
    };
  }, []);

  const rowClass =
    "group flex items-center rounded-md transition-colors " +
    (props.targeted
      ? "bg-hover text-foreground ring-1 ring-muted"
      : props.active
        ? "bg-hover text-foreground shadow-[inset_2px_0_0_var(--primary)]"
        : "text-muted hover:bg-hover hover:text-foreground");

  const dotsClass =
    "mr-1 flex shrink-0 cursor-pointer items-center justify-center rounded-md transition-opacity hover:text-foreground focus-visible:opacity-100 " +
    (props.touch ? "size-10 opacity-100 " : "p-1 ") +
    (props.targeted
      ? "text-foreground opacity-100"
      : props.active
        ? "text-muted opacity-100"
        : props.touch
          ? ""
          : "text-muted opacity-0 group-hover:opacity-100");

  const pinClass =
    "ml-1 flex shrink-0 cursor-pointer items-center justify-center rounded-md transition-opacity hover:text-foreground focus-visible:opacity-100 " +
    (props.touch ? "size-10 opacity-100 " : "p-1 ") +
    (props.targeted
      ? "text-foreground opacity-100"
      : props.active
        ? "text-muted opacity-100"
        : props.touch
          ? ""
          : "text-muted opacity-0 group-hover:opacity-100");

  const typing = count !== null;
  const shown = typing ? displayTitle.slice(0, count) : displayTitle;

  const spinnerNode =
    props.generatingAt > 0 ? (
      <span
        aria-hidden="true"
        className="thy-spinner ml-1 shrink-0 inline-block size-3.5"
        style={{ animationDelay: `-${(Date.now() - props.generatingAt) % SPIN_MS}ms` }}
      >
        <Loader className="size-3.5 text-muted" />
      </span>
    ) : null;

  const titleNode = (
    <span className="flex min-w-0 items-center">
      <span className="truncate min-w-0">{shown}</span>
      {typing ? <span className="thy-caret ml-px inline-block h-4 w-0.5 shrink-0 bg-foreground" /> : null}
    </span>
  );

  return (
    <div className={rowClass}>
      <button
        className={
          "flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-xs " + (props.active ? "font-medium" : "")
        }
        type="button"
        title={title}
        aria-current={props.active ? "true" : undefined}
        aria-label={title}
        onClick={() => {
          props.onOpen();
        }}
      >
        <Dot className={"size-4"} />
        {titleNode}
        {spinnerNode}
      </button>
      <button
        className={pinClass}
        type="button"
        title={props.conversation.pinned === true ? "Unpin chat" : "Pin chat"}
        aria-label={props.conversation.pinned === true ? "Unpin chat" : "Pin chat"}
        onClick={() => {
          props.onPin();
        }}
      >
        <Pin className={"size-3.5 " + (props.conversation.pinned === true && "rotate-45 fill-current")} />
      </button>
      <button
        className={dotsClass}
        type="button"
        aria-label={"Actions for " + title}
        aria-haspopup="menu"
        aria-expanded={props.targeted}
        onClick={(event) => {
          const row = event.currentTarget.parentElement;
          if (row !== null) {
            props.onOpenMenu(row);
          }
        }}
      >
        <MoreHorizontal className={props.touch ? "size-4.5" : "size-4"} />
      </button>
    </div>
  );
}

export { ChatRow };
