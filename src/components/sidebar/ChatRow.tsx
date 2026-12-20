// One sidebar chat row: title button (JS-truncated displayTitle max 60 chars + "...",
// typewriter reveal on fresh titleTypingAt, LoaderPinwheel spinner while that chat's
// stream is live via generatingAt stamp), pin + actions buttons. Hooks-safe component.
import { useEffect, useRef, useState } from "react";
import { Pin, MoreHorizontal, Dot, LoaderPinwheel } from "lucide-react";
import type { Conversation } from "../../lib/storage";

const TYPE_DELAY_MS = 300;
const FRESH_MS = 2000;
// Safety net only: CSS truncates at the row edge long before this length.
const DISPLAY_MAX = 80;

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
  const displayTitle = title.length > DISPLAY_MAX ? `${title.slice(0, DISPLAY_MAX).trimEnd()}...` : title;

  const reduceMotion = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isFresh = (): boolean => props.typingAt > 0 && Date.now() - props.typingAt < FRESH_MS;

  // The row element is what the context menu is positioned against.
  const rowRef = useRef<HTMLDivElement | null>(null);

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
    "group relative flex min-w-0 items-center rounded-md transition-colors " +
    (props.targeted
      ? "bg-hover text-foreground ring-1 ring-muted"
      : props.active
        ? "bg-hover text-foreground shadow-[inset_2px_0_0_var(--accent)]"
        : "text-muted hover:bg-hover hover:text-foreground");

  // Title button spans the whole row. On touch screens the buttons are always visible,
  // so the title stops before them instead of fading under them.
  const titleButtonClass =
    "flex w-full min-w-0 cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-xs " +
    (props.touch ? "min-h-10 pr-[88px] " : "") +
    (props.active ? "font-medium" : "");

  // Floating action area on the right. On desktop it appears on hover (or keyboard focus,
  // or while this row's menu is open) with a gradient that fades the end of the title.
  const actionsClass = props.touch
    ? "absolute inset-y-0 right-0 z-10 flex items-center gap-0.5 pr-1"
    : "absolute inset-y-0 right-0 z-10 flex items-center gap-0.5 rounded-r-md bg-linear-to-l from-hover from-60% to-transparent pl-8 pr-1 transition-opacity " +
      (props.targeted
        ? "opacity-100"
        : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-has-[:focus-visible]:pointer-events-auto group-has-[:focus-visible]:opacity-100");

  const iconButtonClass =
    "flex shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors hover:text-foreground " +
    (props.touch ? "size-10 " : "p-1 ");

  const typing = count !== null;
  const shown = typing ? displayTitle.slice(0, count) : displayTitle;

  const spinnerNode =
    props.generatingAt > 0 ? (
      <LoaderPinwheel aria-hidden="true" className="ml-1 size-3.5 shrink-0 animate-spin text-muted motion-reduce:animate-none" />
    ) : null;

  const titleNode = (
    <span className="flex min-w-0 items-center">
      <span className="min-w-0 truncate">{shown}</span>
      {typing ? <span className="thy-caret ml-px inline-block h-4 w-0.5 shrink-0 bg-foreground" /> : null}
    </span>
  );

  return (
    <div ref={rowRef} className={rowClass}>
      <button
        className={titleButtonClass}
        type="button"
        title={title}
        aria-current={props.active ? "true" : undefined}
        aria-label={title}
        onClick={() => {
          props.onOpen();
        }}
      >
        <Dot className="size-4 shrink-0" />
        {titleNode}
        {spinnerNode}
      </button>
      <div className={actionsClass}>
        <button
          className={iconButtonClass + (props.conversation.pinned === true ? "text-accent" : "text-muted")}
          type="button"
          title={props.conversation.pinned === true ? "Unpin chat" : "Pin chat"}
          aria-label={props.conversation.pinned === true ? "Unpin chat" : "Pin chat"}
          onClick={() => {
            props.onPin();
          }}
        >
          <Pin className={"size-3.5 " + (props.conversation.pinned === true ? "rotate-45 fill-current" : "")} />
        </button>
        <button
          className={iconButtonClass + (props.targeted ? "text-foreground" : "text-muted")}
          type="button"
          aria-label={"Actions for " + title}
          aria-haspopup="menu"
          aria-expanded={props.targeted}
          onClick={() => {
            if (rowRef.current !== null) {
              props.onOpenMenu(rowRef.current);
            }
          }}
        >
          <MoreHorizontal className={props.touch ? "size-4.5" : "size-4"} />
        </button>
      </div>
    </div>
  );
}

export { ChatRow };
