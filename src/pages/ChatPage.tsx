// Chat screen glue: forwards App's per-view state (messages, streaming maps resolved
// to the viewed chat, status spinner stamps, callbacks) down to ChatArea + InputBar,
// or SettingsPage when the settings view is open.
import { useRef } from "react";
import type { ReactNode } from "react";
import type { ChatMessage } from "../lib/llmClient";
import { SettingsPage } from "./SettingsPage/SettingsPage";
import { ChatArea, type ChatAreaHandle } from "../components/chat/ChatArea";
import { InputBar } from "../components/chat/InputBar";
import { PromptList } from "../components/chat/PromptList";
import type { SearchResult } from "../lib/webSearch";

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

function ChatPage(props: {
  chatId: string;
  settingsView: boolean;
  messages: ChatMessage[];
  streaming: StreamInfo | null;
  error: ErrorInfo | null;
  tool: ToolInfo | null;
  canStop: boolean;
  status: string;
  statusAt: number;
  fresh: boolean;
  animAt: number;
  bannerOutAt: number;
  onboarding: boolean;
  probeFailed: boolean;
  connectedAt: number;
  onboardOutAt: number;
  thinkingLevel: string;
  searchProvider: string;
  onSearch: (provider: string) => void;
  onSend: (text: string) => void;
  onRegenerate: (index: number) => void;
  onStop: () => void;
  onThinking: (level: string) => void;
  onClose: () => void;
  onCleared: () => void;
  onChatsChanged: () => void;
  onAskClear: (onYes: () => void) => void;
  onAskReset: (onYes: () => void) => void;
  notify: (text: string, icon: ReactNode, tone: string) => void;
  onConnectionSaved: () => void;
}) {
  const chatAreaRef = useRef<ChatAreaHandle | null>(null);

  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col">
      {props.settingsView ? (
        <SettingsPage
          onClose={props.onClose}
          onCleared={props.onCleared}
          onChatsChanged={props.onChatsChanged}
          notify={props.notify}
          onAskClear={props.onAskClear}
          onAskReset={props.onAskReset}
        />
      ) : null}
      {props.settingsView === false ? (
        <div className="flex min-h-0 min-w-0 flex-1">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <ChatArea
              ref={chatAreaRef}
              chatId={props.chatId}
              messages={props.messages}
              streaming={props.streaming}
              error={props.error}
              tool={props.tool}
              canStop={props.canStop}
              onStop={props.onStop}
              onRegenerate={props.onRegenerate}
              fresh={props.fresh}
              bannerOutAt={props.bannerOutAt}
              onboarding={props.onboarding}
              probeFailed={props.probeFailed}
              connectedAt={props.connectedAt}
              onboardOutAt={props.onboardOutAt}
              onConnectionSaved={props.onConnectionSaved}
              search_provider={""}
            />
            <InputBar
              onSend={props.onSend}
              thinkingLevel={props.thinkingLevel}
              onThinking={props.onThinking}
              searchProvider={props.searchProvider}
              onSearch={props.onSearch}
              onStop={props.onStop}
              busy={props.canStop}
              status={props.status}
              statusAt={props.statusAt}
              fresh={props.fresh}
              animAt={props.animAt}
              onboarding={props.onboarding}
              notify={props.notify}
            />
          </div>
          {/* Right-side prompt navigator (ChatGPT-style list of user prompts). */}
          <PromptList messages={props.messages} onboarding={props.onboarding} onScrollTo={(index) => chatAreaRef.current?.scrollToMessage(index)} />
        </div>
      ) : null}
    </main>
  );
}

export { ChatPage };
