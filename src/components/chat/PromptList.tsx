// Right-side prompt navigator (ChatGPT-style): a scrollable timeline of the
// user prompts in the current chat. Clicking one smooth-scrolls the chat to
// that message, and the prompt currently in view is highlighted. Rendered by
// ChatPage beside ChatArea+InputBar; hidden on narrow screens and while
// onboarding or when the chat has no prompts yet.
import { useEffect, useMemo, useRef, useState } from "react";
import type { ChatMessage } from "../../lib/llmClient";

// The chat scroller marks each user bubble with data-user-msg=<index>; we find
// it and scroll it into view. Auto-follow (stickRef) pauses because the scroll
// event lands away from the bottom.
function scrollToMessage(index: number): void {
  const el = document.querySelector(`[data-user-msg="${index}"]`);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
}

type Prompt = { index: number; content: string };

function PromptList(props: { messages: ChatMessage[]; onboarding: boolean }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);

  const prompts = useMemo<Prompt[]>(() => {
    const result: Prompt[] = [];
    props.messages.forEach((message, index) => {
      const content = message.content ?? "";
      if (message.role === "user" && content.trim() !== "") {
        result.push({ index, content });
      }
    });
    return result;
  }, [props.messages]);

  // Track which user message is on screen; the first visible one is "active".
  useEffect(() => {
    if (props.onboarding === true || prompts.length === 0) {
      return;
    }

    const visible = new Set<number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const index = Number((entry.target as HTMLElement).dataset.userMsg);
          if (entry.isIntersecting) {
            visible.add(index);
          } else {
            visible.delete(index);
          }
        }
        if (visible.size > 0) {
          setActiveIndex(Math.min(...visible));
        }
      },
      { rootMargin: "0px 0px -40% 0px", threshold: 0 },
    );

    for (const prompt of prompts) {
      const el = document.querySelector(`[data-user-msg="${prompt.index}"]`);
      if (el !== null) {
        observer.observe(el);
      }
    }

    return () => {
      observer.disconnect();
    };
  }, [prompts, props.onboarding]);

  // Keep the active entry visible inside the navigator's own scroll area.
  useEffect(() => {
    if (activeIndex === null) {
      return;
    }
    const el = listRef.current?.querySelector(`[data-prompt-nav="${activeIndex}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  if (props.onboarding === true || prompts.length === 0) {
    return null;
  }

  return (
    // bg-background + extra top padding: the panel matches the page and the
    // header clears the fixed top-right ThemeToggle instead of colliding with it.
    <aside
      aria-label="Your message history in this chat"
      className="hidden lg:flex w-72 shrink-0 min-h-0 flex-col border-l border-border bg-background"
    >
      <div className="shrink-0 px-5 pb-3 pt-12">
        <h2 className="text-[13px] font-semibold tracking-tight text-foreground">Your Message History</h2>
        {/* Total-count chip - not needed for now; kept commented for a possible return.
            <span className="text-xs tabular-nums text-muted">{prompts.length}</span> */}
      </div>

      <nav className="thin-scroll min-h-0 flex-1 overflow-y-auto px-2 pb-6">
        <ul ref={listRef} className="flex flex-col">
          {prompts.map((entry, position) => {
            const isActive = entry.index === activeIndex;
            const isFirst = position === 0;
            const isLast = position === prompts.length - 1;

            return (
              <li key={`prompt-${entry.index}`} className="group relative">
                {/* Rail: runs through the centre of the numbered nodes, trimmed at
                    both ends so it only spans node-to-node, and skipped entirely
                    when there is a single prompt. Each row is a fixed 32px high
                    (single-line snippet), so the node centre sits at 16px. */}
                {prompts.length > 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-[19.5px] w-px bg-border ${isFirst ? "top-4" : "top-0"} ${isLast ? "h-4" : "bottom-0"}`}
                  />
                )}

                {/* Numbered node (1-based position in this chat). Opaque background
                    so the rail passes behind it. */}
                <span
                  aria-hidden="true"
                  className={`absolute left-2.5 top-1.5 flex size-5 items-center justify-center rounded-full border text-[10px] font-semibold tabular-nums transition-colors ${
                    isActive
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background text-muted group-hover:border-foreground group-hover:text-foreground"
                  }`}
                >
                  {position + 1}
                </span>

                <button
                  className={`block h-8 w-full cursor-pointer rounded-md pl-10 pr-3 text-left text-xs leading-8 transition-colors focus-visible:outline focus-visible:-outline-offset-2 focus-visible:outline-foreground ${
                    isActive ? "font-medium text-foreground" : "text-muted hover:bg-hover hover:text-foreground"
                  }`}
                  type="button"
                  title={entry.content}
                  data-prompt-nav={entry.index}
                  aria-current={isActive ? "true" : undefined}
                  onClick={() => {
                    setActiveIndex(entry.index);
                    scrollToMessage(entry.index);
                  }}
                >
                  {/* Single-line snippet: whitespace collapsed, truncated with an
                      ellipsis at the panel edge; full text lives in the title. */}
                  <span className="block truncate">{entry.content.replace(/\s+/g, " ").trim()}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}

export { PromptList };
