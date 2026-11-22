import { useState, useEffect, useRef } from "react";
import { Cpu, Keyboard, Lock, Monitor, ShieldCheck } from "lucide-react";
import type { ChatMessage } from "../lib/llmClient";
import { listModels, normalizeBaseUrl } from "../lib/llmClient";
import { testConnection } from "../lib/connection";
import { loadSettings, saveSettings } from "../lib/storage";
import type { Settings } from "../lib/storage";
import { OnboardingCard } from "./OnboardingCard";
import { ConnectionToast } from "./ConnectionToast";
import { ErrorCard } from "./ErrorCard";
import { MessageRenderer } from "./MessageRenderer";
import { StreamingMessage } from "./StreamingMessage";
import { ToolCard } from "./ToolCard";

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
};

const NEAR_BOTTOM_PX = 80;

const PRIVACY_FEATURES = [
  {
    icon: <Monitor className="size-4" />,
    title: "Runs in your browser",
    text: "Nothing to install and no account to create.",
  },
  {
    icon: <Cpu className="size-4" />,
    title: "Your own model",
    text: "Messages go straight to the server you configure.",
  },
  {
    icon: <Lock className="size-4" />,
    title: "No tracking",
    text: "No analytics. Chats are saved only in this browser.",
  },
];

const kbdClass = "rounded-md border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] text-foreground";

/**
 * Welcome banner displayed on a fresh chat.
 */
function PrivacyBanner() {
  return (
    <section
      aria-label="Privacy and local AI information"
      className="relative isolate w-full overflow-hidden rounded-2xl border border-border bg-linear-to-br from-surface to-hover/40 p-4 shadow-sm sm:p-6"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 -z-10 size-64 rounded-full bg-emerald-500/10 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 -z-10 size-56 rounded-full bg-primary/5 blur-3xl" />

      <div className="relative flex flex-col gap-4 sm:gap-5">
        <div className="flex items-center gap-3 sm:gap-5">
          <div className="relative shrink-0">
            <img
              className="size-12 rounded-2xl border border-border bg-background object-cover p-1 shadow-md sm:size-18"
              src="/thy_local_chat_logo.png"
              alt="Thy Local Chat logo"
            />
            <span className="absolute -bottom-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full border-2 border-surface bg-emerald-500 text-white shadow-sm sm:size-6">
              <ShieldCheck className="size-3 sm:size-3.5" />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <span className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Private by design
            </span>
            <h2 className="mt-1 text-balance text-lg font-semibold leading-tight tracking-tight text-foreground sm:text-2xl">
              Your AI. Your machine. Your conversations.
            </h2>
          </div>
        </div>

        <p className="max-w-xl text-sm leading-relaxed text-muted">
          Chat runs in your browser and connects directly to the model server on your own computer.
        </p>

        {/* Compact rows on phones, three columns from sm up. */}
        <ul className="grid gap-2 sm:grid-cols-3">
          {PRIVACY_FEATURES.map((feature) => {
            return (
              <li key={feature.title} className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-2.5 sm:p-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-hover text-foreground">{feature.icon}</span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{feature.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">{feature.text}</p>
                </div>
              </li>
            );
          })}
        </ul>

        {/* Keyboard shortcut is meaningless on touch devices. */}
        <p className="hidden flex-wrap items-center gap-1.5 text-xs text-muted sm:flex">
          <Keyboard className="size-3.5" />
          New chat:
          <kbd className={kbdClass}>Ctrl</kbd>+<kbd className={kbdClass}>Alt</kbd>+<kbd className={kbdClass}>N</kbd>
        </p>
      </div>
    </section>
  );
}

function ChatArea(props: {
  messages: ChatMessage[];
  streaming: StreamInfo | null;
  error: ErrorInfo | null;
  tool: ToolInfo | null;
  canStop: boolean;
  onStop: () => void;
  onRegenerate: (index: number) => void;
  showReasoning: boolean;
  fresh?: boolean;
}) {
  const [cardState, setCardState] = useState<CardState>({
    settings: loadSettings(),
    status: "idle",
    models: [],
    hints: [],
  });

  const [autoToast, setAutoToast] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);

  const showOnboarding = cardState.settings.connectionTested === false;
  const showBanner = props.fresh === true && showOnboarding === false;

  useEffect(() => {
    const saved = loadSettings();

    void listModels(saved.baseUrl, saved.apiKey).then(
      () => {
        if (saved.connectionTested === false) {
          const tested: Settings = {
            ...saved,
            baseUrl: normalizeBaseUrl(saved.baseUrl),
            connectionTested: true,
          };

          void saveSettings(tested);

          setCardState((current) => {
            return {
              ...current,
              settings: tested,
            };
          });
        }
      },
      () => {
        setAutoToast(true);
      },
    );
  }, []);

  const onScroll = (): void => {
    const node = scrollRef.current;

    if (node === null) {
      return;
    }

    stickRef.current = node.scrollHeight - node.scrollTop - node.clientHeight < NEAR_BOTTOM_PX;
  };

  // Follow the bottom whenever the content grows or changes height.
  // This includes streaming tokens and expanding code blocks.
  useEffect(() => {
    const scroller = scrollRef.current;
    const content = contentRef.current;

    if (scroller === null || content === null || typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(() => {
      if (stickRef.current) {
        scroller.scrollTop = scroller.scrollHeight;
      }
    });

    observer.observe(content);

    return () => {
      observer.disconnect();
    };
  }, []);

  // Sending a message always jumps to the bottom.
  useEffect(() => {
    const node = scrollRef.current;

    if (node === null || showOnboarding) {
      return;
    }

    const last = props.messages.length > 0 ? props.messages[props.messages.length - 1] : null;

    if (last !== null && last.role === "user") {
      stickRef.current = true;
      node.scrollTop = node.scrollHeight;
    }
  }, [props.messages, showOnboarding]);

  const runTest = (url: string, apiKey: string) => {
    setCardState((current) => {
      return {
        ...current,
        status: "testing",
        models: [],
        hints: [],
      };
    });

    const saved0 = loadSettings();
    const key = apiKey === "" ? saved0.apiKey : apiKey;

    void testConnection(url, key, true, (ok, models, hints, tested) => {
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
          {/* Fresh chat welcome banner */}
          {showBanner ? <PrivacyBanner /> : null}

          {/* Connection onboarding */}
          {showOnboarding ? (
            <OnboardingCard
              baseUrl={cardState.settings.baseUrl}
              apiKey={cardState.settings.apiKey}
              status={cardState.status}
              models={cardState.models}
              hints={cardState.hints}
              onTest={runTest}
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

                const reasoning = props.showReasoning ? (message.reasoning ?? "") : "";

                const canRegenerate = role === "assistant" && index > 0 && props.messages[index - 1].role === "user";

                return (
                  <MessageRenderer
                    key={`msg-${index}`}
                    role={role}
                    content={content}
                    reasoning={reasoning}
                    onRegenerate={canRegenerate ? () => props.onRegenerate(index) : undefined}
                  />
                );
              })
            : null}

          {/* Tool execution */}
          {showOnboarding === false && props.tool != null ? <ToolCard query={props.tool.query} /> : null}

          {/* Streaming response */}
          {showOnboarding === false && props.streaming != null ? (
            <StreamingMessage
              reasoning={props.showReasoning ? props.streaming.reasoning : ""}
              content={props.streaming.content}
              canStop={props.canStop}
              onStop={props.onStop}
            />
          ) : null}

          {/* Errors */}
          {showOnboarding === false && props.error != null ? <ErrorCard hints={props.error.hints} message={props.error.message} /> : null}
        </div>
      </div>

      {/* Connection notification */}
      {showOnboarding === false && autoToast && cardState.status !== "ok" ? <ConnectionToast baseUrl={cardState.settings.baseUrl} /> : null}
    </div>
  );
}

export { ChatArea };
