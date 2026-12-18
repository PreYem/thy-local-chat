// Chat screen glue: forwards App's per-view state (messages, streaming maps resolved
// to the viewed chat, status spinner stamps, callbacks) down to ChatArea + InputBar,
// or SettingsPage when the settings view is open.
import type { ReactNode } from "react";
import type { ChatMessage } from "../lib/llmClient";
import { SettingsPage } from "./SettingsPage/SettingsPage";
import { ChatArea } from "../components/chat/ChatArea";
import { InputBar } from "../components/chat/InputBar";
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
  connectedAt: number;
  onboardOutAt: number;
  thinkingLevel: string;
  showReasoning: boolean;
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
        <ChatArea
          messages={props.messages}
          streaming={props.streaming}
          error={props.error}
          tool={props.tool}
          canStop={props.canStop}
          onStop={props.onStop}
          onRegenerate={props.onRegenerate}
          showReasoning={props.showReasoning}
          fresh={props.fresh}
          bannerOutAt={props.bannerOutAt}
          onboarding={props.onboarding}
          connectedAt={props.connectedAt}
          onboardOutAt={props.onboardOutAt}
          onConnectionSaved={props.onConnectionSaved}
        />
      ) : null}
      {props.settingsView === false ? (
        <InputBar
          onSend={props.onSend}
          thinkingLevel={props.thinkingLevel}
          onThinking={props.onThinking}
          busy={props.canStop}
          status={props.status}
          statusAt={props.statusAt}
          fresh={props.fresh}
          animAt={props.animAt}
          onboarding={props.onboarding}
        />
      ) : null}
    </main>
  );
}

export { ChatPage };
