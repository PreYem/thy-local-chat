// Chat viewport: stacks message list, tool card, streaming message, error card,
// welcome banner/onboarding, connection hint and the header bar. Pure renderer -
// all state arrives as props from App; renders InputBar above the message column.
import { Fragment, useState, useEffect, useRef } from "react";
import type { ChatMessage } from "../../lib/llmClient";
import { testConnection } from "../../lib/connection";
import { loadSettings } from "../../lib/storage";
import type { Settings } from "../../lib/storage";
import { OnboardingCard } from "./OnboardingCard";
import { InitialChatBanner } from "./InitialChatBanner";
import { ErrorCard } from "./ErrorCard";
import { MessageRenderer } from "./MessageRenderer";
import { StreamingMessage } from "./StreamingMessage";
import { ToolCard } from "./ToolCard";
import type { SearchResult } from "../../lib/webSearch";

type CardState = {
  settings: Settings;
  status: "idle" | "testing" | "ok" | "fail";
  models: string[];
  hints: string[];
};

type StreamInfo = {
  id: number;
  reasoning: string;
  content: string;
};

type ErrorInfo = {
  hints: string[];
  message: string;
};

type ToolInfo = {
  query: string;
  provider: string;
  results: SearchResult[];
};

const NEAR_BOTTOM_PX = 80;

function ChatArea(props: {
  messages: ChatMessage[];
  streaming: StreamInfo | null;
  error: ErrorInfo | null;
  tool: ToolInfo | null;
  canStop: boolean;
  onStop: () => void;
  onRegenerate: (index: number) => void;
  fresh?: boolean;
  bannerOutAt?: number;
  onboarding: boolean;
  probeFailed?: boolean;
  connectedAt: number;
  onboardOutAt: number;
  search_provider: string;
  onConnectionSaved: () => void;
}) {
  const [cardState, setCardState] = useState<CardState>({
    settings: loadSettings(),
    status: "idle",
    models: [],
    hints: [],
  });

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  // The scrollTop the follow loop set itself. A scroll landing on this position is
  // ours, so it never disarms follow - only a real user scroll does. This is what
  // keeps the view pinned to the streaming reply instead of getting stuck.
  // NaN means "no programmatic target": Math.abs(x - NaN) is NaN, so no real
  // scrollTop can ever match it while follow is unarmed.
  const followTargetRef = useRef(Number.NaN);

  const showOnboarding = props.onboarding === true;
  const showBanner = props.fresh === true && props.onboarding === false;

  const onScroll = (): void => {
    const node = scrollRef.current;

    if (node === null) {
      return;
    }

    // This scroll landed where the follow loop put it: it is ours, so leave
    // stickRef untouched (content growth + easing must never cancel follow).
    if (Math.abs(node.scrollTop - followTargetRef.current) < 2) {
      return;
    }

    // A real user scroll: follow again only when they are back near the bottom.
    const gap = node.scrollHeight - node.scrollTop - node.clientHeight;
    stickRef.current = gap < NEAR_BOTTOM_PX;
    // Invalidate the old follow target so scrolling back down to the bottom reads
    // as a user scroll (re-arm) instead of matching the stale programmatic position.
    followTargetRef.current = Number.NaN;
  };

  // Ease the view toward the bottom instead of jumping, so the user bubble
  // glides up smoothly while the assistant streams its reply. A requestAnimationFrame
  // loop closes ~22% of the remaining gap every frame: a big jump settles in
  // ~250ms and streaming stays glued to the reply without the stepped, sluggish
  // motion of an old-style fixed-interval scroll.
  useEffect(() => {
    const scroller = scrollRef.current;

    if (scroller === null) {
      return;
    }

    let rafId = 0;

    const tick = (): void => {
      rafId = window.requestAnimationFrame(tick);

      if (stickRef.current === false) {
        return;
      }

      const node = scrollRef.current;

      if (node === null) {
        return;
      }

      const max = node.scrollHeight - node.clientHeight;
      const gap = max - node.scrollTop;

      // Already (visually) at the bottom: sub-pixel residue is invisible, so do
      // nothing instead of fighting the browser's scroll rounding.
      if (gap <= 0.75) {
        return;
      }

      const next = node.scrollTop + gap * 0.22;
      followTargetRef.current = next;
      node.scrollTop = next;
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Sending a message re-arms the follow (no instant jump).
  useEffect(() => {
    if (showOnboarding) {
      return;
    }

    const last = props.messages.length > 0 ? props.messages[props.messages.length - 1] : null;

    if (last !== null && last.role === "user") {
      stickRef.current = true;
    }
  }, [props.messages, showOnboarding]);

  const setTesting = (): void => {
    setCardState((current) => {
      return {
        ...current,
        status: "testing",
        models: [],
        hints: [],
      };
    });
  };

  // Test button: probe the endpoint and list its models. Never saves, never
  // marks connectionTested - the onboarding screen stays.
  const runTest = (url: string, apiKey: string) => {
    setTesting();

    const saved0 = loadSettings();
    const key = apiKey === "" ? saved0.apiKey : apiKey;

    void testConnection(url, key, false, (ok, models, hints) => {
      setCardState((current) => {
        if (ok) {
          return {
            ...current,
            status: "ok",
            models,
          };
        }

        return {
          ...current,
          status: "fail",
          hints,
        };
      });
    });
  };

  // Save button: probe and, on success, persist (connectionTested -> true),
  // which hides onboarding and shows the welcome banner.
  const runSave = (url: string, apiKey: string) => {
    setTesting();

    const saved0 = loadSettings();
    const key = apiKey === "" ? saved0.apiKey : apiKey;

    void testConnection(url, key, true, (ok, models, hints, tested) => {
      if (ok && tested != null) {
        props.onConnectionSaved();
      }

      setCardState((current) => {
        if (ok && tested != null) {
          return {
            ...current,
            settings: tested,
            status: "ok",
            models,
          };
        }

        return {
          ...current,
          status: "fail",
          hints,
        };
      });
    });
  };

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      <div ref={scrollRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain [overflow-anchor:none]">
        <div
          ref={contentRef}
          className={
            "mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-3 px-3 pb-4 pt-4 sm:gap-4 sm:px-4 sm:pt-6 " +
            "pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:pl-4 sm:pr-4 " +
            (showBanner ? "min-h-full justify-start pt-4 sm:pt-[10vh]" : "")
          }
        >
          {/* Fresh chat welcome banner (fades out for BANNER window when chat starts) */}
          {showBanner ? <InitialChatBanner enteredAt={props.connectedAt} /> : null}
          {showBanner === false && showOnboarding === false && props.bannerOutAt != null && Date.now() - props.bannerOutAt < 300 ? (
            <InitialChatBanner fadingAt={props.bannerOutAt} />
          ) : null}

          {/* Connection onboarding */}
          {showOnboarding ? (
            <OnboardingCard
              baseUrl={cardState.settings.baseUrl}
              apiKey={cardState.settings.apiKey}
              status={cardState.status}
              models={cardState.models}
              hints={cardState.hints}
              probeFailed={props.probeFailed}
              onTest={runTest}
              onSave={runSave}
            />
          ) : null}

          {/* Onboarding fade-out window (card fades away for 300ms after Save) */}
          {showOnboarding === false && props.onboardOutAt != null && props.onboardOutAt !== 0 && Date.now() - props.onboardOutAt < 300 ? (
            <OnboardingCard
              baseUrl={cardState.settings.baseUrl}
              apiKey={cardState.settings.apiKey}
              status={cardState.status}
              models={cardState.models}
              hints={cardState.hints}
              onTest={runTest}
              onSave={runSave}
              fadingAt={props.onboardOutAt}
            />
          ) : null}

          {/* Chat history */}
          {showOnboarding === false
            ? props.messages.map((message, index) => {
                const role = message.role ?? "";

                if (role === "tool") {
                  return null;
                }

                const content = message.content ?? "";

                // Captured thinking is ALWAYS shown: the thinking toggle only decides
                // whether the NEXT prompt thinks (chatRunner), never whether stored
                // reasoning stays visible.
                const reasoning = message.reasoning ?? "";

                // Walk back past tool-call / tool messages to find the user turn,
                // so the real answer after a search still gets a Regenerate button.
                const searchResults = message.search_results ?? [];
                const triggeredSearch = searchResults.length > 0;

                let canRegenerate = false;

                // The text before a search ("let me look that up") is an intermediate
                // turn: no Regenerate on it, only on the final answer.
                if (role === "assistant" && content !== "" && triggeredSearch === false) {
                  for (let i = index - 1; i >= 0; i--) {
                    const prevRole = props.messages[i].role;

                    if (prevRole === "user") {
                      canRegenerate = true;
                      break;
                    }

                    if (prevRole !== "tool" && prevRole !== "assistant") {
                      break;
                    }
                  }
                }

                // One keyed Fragment per message: the list item keeps the same
                // identity whether or not the message carries search results,
                // so React no longer remounts it (the flicker) and no key warning.
                const renderer = (
                  <MessageRenderer
                    role={role}
                    content={content}
                    reasoning={reasoning}
                    tokenStats={message.tokenStats}
                    showActions={triggeredSearch === false}
                    onRegenerate={canRegenerate ? () => props.onRegenerate(index) : undefined}
                  />
                );
                return (
                  <Fragment key={`msg-${index}`}>
                    {/* User bubbles get a data-user-msg anchor so the right-side
                        prompt navigator (PromptList) can scroll to them.
                        scroll-mt-4 (16px) makes scrollIntoView land the bubble a
                        little below the top edge instead of flush against it. */}
                    {role === "user" ? <div data-user-msg={index} className="scroll-mt-4">{renderer}</div> : renderer}
                    {triggeredSearch ? (
                      <ToolCard query={message.search_query ?? ""} provider={message.search_provider ?? ""} results={searchResults} />
                    ) : null}
                  </Fragment>
                );
              })
            : null}

          {/* Tool execution */}
          {showOnboarding === false && props.tool != null ? (
            <ToolCard query={props.tool.query} provider={props.tool.provider} results={props.tool.results} />
          ) : null}

          {/* Streaming response */}
          {showOnboarding === false && props.streaming != null ? (
            <StreamingMessage
              reasoning={props.streaming.reasoning}
              content={props.streaming.content}
              canStop={props.canStop}
            />
          ) : null}

          {/* Errors */}
          {showOnboarding === false && props.error != null ? <ErrorCard hints={props.error.hints} message={props.error.message} /> : null}
        </div>
      </div>
    </div>
  );
}

export { ChatArea };
