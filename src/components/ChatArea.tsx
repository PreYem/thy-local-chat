import { useState, useEffect, useRef } from "react";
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

function ChatArea(props: {
  messages: ChatMessage[];
  streaming: StreamInfo | null;
  error: ErrorInfo | null;
  tool: ToolInfo | null;
  canStop: boolean;
  onStop: () => void;
  onRegenerate: (index: number) => void;
  showReasoning: boolean;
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
            return { ...current, settings: tested };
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

  // Follow the bottom whenever the content grows or changes height (streaming tokens,
  // code blocks growing, the streaming message being swapped for the final one),
  // but only if the user hasn't scrolled up.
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
      return { ...current, status: "testing", models: [], hints: [] };
    });
    const saved0 = loadSettings();
    const key = apiKey === "" ? saved0.apiKey : apiKey;
    void testConnection(url, key, true, (ok, models, hints, tested) => {
      setCardState((current) => {
        if (ok && tested != null) {
          return { ...current, settings: tested, status: "ok", models: models };
        }
        return { ...current, status: "fail", hints: hints };
      });
    });
  };

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain [overflow-anchor:none]"
      >
        <div ref={contentRef} className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pb-4 pt-6">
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
          {showOnboarding === false && props.tool != null ? <ToolCard query={props.tool.query} /> : null}
          {showOnboarding === false && props.streaming != null ? (
            <StreamingMessage
              reasoning={props.showReasoning ? props.streaming.reasoning : ""}
              content={props.streaming.content}
              canStop={props.canStop}
              onStop={props.onStop}
            />
          ) : null}
          {showOnboarding === false && props.error != null ? <ErrorCard hints={props.error.hints} message={props.error.message} /> : null}
        </div>
      </div>
      {showOnboarding === false && autoToast && cardState.status !== "ok" ? <ConnectionToast baseUrl={cardState.settings.baseUrl} /> : null}
    </div>
  );
}

export { ChatArea };