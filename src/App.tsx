import { useState, useEffect, useRef } from "react";
import type { ChatMessage } from "./lib/llmClient";
import { connectionIssueHints, pickModel } from "./lib/llmClient";
import {
  saveConversation,
  getConversation,
  nextConversationId,
  deleteConversation,
  clearAllConversations,
  renameConversation,
  togglePin,
  toggleArchive,
} from "./lib/storage";
import { loadSettings, saveSettings } from "./lib/storage";
import { browserCanceledHints, noModelHints } from "./lib/errorHints";
import type { Settings } from "./lib/storage";
import { run as chatRun } from "./lib/chatRunner";
import { downloadConversation } from "./lib/exportMd";
import type { ReactNode } from "react";
import { Archive, Pin, Trash, FileDown, Pencil } from "lucide-react";
import { Notification, TOAST_MS, TOAST_SLIDE_MS, TOAST_MAX } from "./components/global/Notification";
import type { NotificationItem } from "./components/global/Notification";

import { Sidebar } from "./components/sidebar/Sidebar";
import { ChatPage } from "./pages/ChatPage";
import { ThemeToggle } from "./components/global/ThemeToggle";
import { ConfirmModal, MODAL_ANIM_MS } from "./components/global/ConfirmModal";

type ConfirmModalState = {
  message: string;
  tone: string;
  confirmLabel: string;
  closingAt: number;
};

type ChatRecord = {
  id: string;
  title: string;
  messages: ChatMessage[];
  autoTitled?: boolean;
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

function App() {
  const [chat, setChat] = useState<ChatRecord | null>(null);
  const [streaming, setStreaming] = useState<StreamInfo | null>(null);
  const [errorCard, setErrorCard] = useState<ErrorInfo | null>(null);
  const [toolCard, setToolCard] = useState<ToolInfo | null>(null);
  const abortRef = useRef<() => void>(() => undefined);
  const streamTokenRef = useRef(0);
  const autoTitledRef = useRef(false);
  const chatIdRef = useRef("");
  const titleTypingIdRef = useRef("");
  const titleTypingAtRef = useRef(0);
  autoTitledRef.current = chat != null && chat.autoTitled === true;
  chatIdRef.current = chat == null ? "" : chat.id;
  const [settingsView, setSettingsView] = useState(window.location.pathname.indexOf("/settings") >= 0);

  const goHome = (): void => {
    window.history.pushState(null, "", "/");
  };
  const goToSettings = (): void => {
    window.history.pushState(null, "", "/settings");
  };
  const goToChat = (id: string): void => {
    window.history.pushState(null, "", `/chat/${encodeURIComponent(id)}`);
  };

  const cancelStream = (): void => {
    streamTokenRef.current = 0;
    const stop = abortRef.current;
    abortRef.current = () => undefined;
    try {
      stop();
    } catch {
      // ignore abort errors
    }
    setStreaming(null);
    setToolCard(null);
  };

  const chatPathMatch = window.location.pathname.match(/^\/chat\/(.+)$/);
  const chatIdFromPath = chatPathMatch === null ? "" : decodeURIComponent(chatPathMatch[1]);

  useEffect(() => {
    if (chatIdFromPath === "") {
      return;
    }
    void getConversation(chatIdFromPath).then(
      (found) => {
        if (found != null) {
          setChat({ id: found.id, title: found.title, messages: found.messages, autoTitled: found.autoTitled === true });
        }
      },
      () => void 0,
    );
  }, []);

  // Back / forward button support
  useEffect(() => {
    const onPop = (): void => {
      const path = window.location.pathname;
      if (path.indexOf("/settings") >= 0) {
        setSettingsView(true);
        return;
      }
      setSettingsView(false);
      const match = path.match(/^\/chat\/(.+)$/);
      if (match === null) {
        streamTokenRef.current = 0;
        const stop = abortRef.current;
        abortRef.current = () => undefined;
        try {
          stop();
        } catch {
          // ignore
        }
        setStreaming(null);
        setToolCard(null);
        setErrorCard(null);
        setChat(null);
        return;
      }
      const id = decodeURIComponent(match[1]);
      if (id === chatIdRef.current) {
        return;
      }
      streamTokenRef.current = 0;
      const stop = abortRef.current;
      abortRef.current = () => undefined;
      try {
        stop();
      } catch {
        // ignore
      }
      setStreaming(null);
      setToolCard(null);
      setErrorCard(null);
      void getConversation(id).then(
        (found) => {
          if (found != null) {
            setChat({ id: found.id, title: found.title, messages: found.messages, autoTitled: found.autoTitled === true });
          } else {
            setChat(null);
          }
        },
        () => void 0,
      );
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
    };
  }, []);

  const toggleSettings = (): void => {
    const next = !settingsView;
    setSettingsView(next);
    if (next) {
      goToSettings();
    } else {
      goHome();
    }
  };

  const activeModel = (settings: Settings): string => {
    return pickModel(settings.model);
  };

  const [thinkingLevel, setThinkingLevel] = useState(loadSettings().thinkingLevel);
  const [chatListKey, setChatListKey] = useState(0);
  const [toasts, setToasts] = useState<NotificationItem[]>([]);
  const toastSeq = useRef(0);

  const notify = (text: string, icon: ReactNode, tone: string): void => {
    toastSeq.current = toastSeq.current + 1;
    const id = toastSeq.current;
    setToasts((list) => {
      const next = list.concat([{ id: id, text: text, icon: icon, tone: tone, out: false, birth: Date.now(), outAt: 0 }]);
      return next.length > TOAST_MAX ? next.slice(next.length - TOAST_MAX) : next;
    });
    void window.setTimeout(() => {
      setToasts((list) => {
        return list.map((item) => (item.id === id ? { ...item, out: true, outAt: Date.now() } : item));
      });
    }, TOAST_MS);
    void window.setTimeout(() => {
      setToasts((list) => {
        return list.filter((item) => item.id !== id);
      });
    }, TOAST_MS + TOAST_SLIDE_MS);
  };

  const dismissToast = (id: number): void => {
    setToasts((list) => {
      return list.map((item) => (item.id === id ? { ...item, out: true, outAt: Date.now() } : item));
    });
    void window.setTimeout(() => {
      setToasts((list) => {
        return list.filter((item) => item.id !== id);
      });
    }, TOAST_SLIDE_MS);
  };

  const [confirmModal, setConfirmModal] = useState<ConfirmModalState | null>(null);
  const confirmCallbacks = useRef<() => void>(() => void 0);
  const confirmAt = useRef(0);

  const askConfirm = (message: string, tone: string, confirmLabel: string, onYes: () => void): void => {
    if (confirmModal !== null && confirmModal.closingAt === 0) {
      return;
    }
    confirmCallbacks.current = onYes;
    confirmAt.current = Date.now();
    setConfirmModal({ message: message, tone: tone, confirmLabel: confirmLabel, closingAt: 0 });
  };

  const closeConfirm = (): void => {
    setConfirmModal((current) => {
      return current === null || current.closingAt !== 0 ? current : { ...current, closingAt: Date.now() };
    });
    void window.setTimeout(() => {
      setConfirmModal((current) => {
        // Remove the modal once the close animation has finished.
        return current === null || current.closingAt === 0 ? current : null;
      });
    }, MODAL_ANIM_MS);
  };

  const confirmYes = (): void => {
    if (confirmModal === null || confirmModal.closingAt !== 0) {
      return;
    }
    const callback = confirmCallbacks.current;
    closeConfirm();
    callback();
  };

  const confirmNo = (): void => {
    if (confirmModal === null || confirmModal.closingAt !== 0) {
      return;
    }
    closeConfirm();
  };

  const persist = (id: string, title: string, messages: ChatMessage[], markTitled: boolean): void => {
    void getConversation(id).then(
      (found) => {
        void saveConversation({
          id: id,
          title: title,
          createdAt: found === undefined ? Date.now() : found.createdAt,
          updatedAt: Date.now(),
          messages: messages,
          pinned: found === undefined ? undefined : found.pinned,
          pinnedAt: found === undefined ? undefined : found.pinnedAt,
          archived: found === undefined ? undefined : found.archived,
          archivedAt: found === undefined ? undefined : found.archivedAt,
          autoTitled: markTitled === true ? true : found === undefined ? undefined : found.autoTitled,
        }).then(() => {
          setChatListKey((current) => current + 1);
        });
      },
      () => void 0,
    );
  };

  const runStream = (id: string, title: string, history: ChatMessage[], settings: Settings): void => {
    const streamId = Date.now();
    streamTokenRef.current = streamId;
    const isCurrent = (): boolean => streamTokenRef.current === streamId;
    const hasAssistantYet = history.some((entry) => entry.role === "assistant");
    const titleDirective = hasAssistantYet === false && autoTitledRef.current !== true;
    let autoTitle: string | null = null;
    void chatRun({
      baseUrl: settings.baseUrl,
      apiKey: settings.apiKey,
      model: activeModel(settings),
      systemPrompt: settings.systemPrompt,
      aboutUser: settings.aboutUser,
      temperature: settings.temperature,
      maxTokens: settings.maxTokens,
      history: history,
      webSearchEnabled: settings.webSearchEnabled,
      searxngUrl: settings.searxngUrl,
      thinkingLevel: thinkingLevel,
      onPaint: (reasoning: string, content: string) => {
        if (!isCurrent()) {
          return;
        }
        setStreaming({ id: streamId, reasoning: reasoning, content: content });
      },
      onTool: (query: string) => {
        if (!isCurrent()) {
          return;
        }
        setToolCard({ query: query });
      },
      onToolDone: () => {
        if (!isCurrent()) {
          return;
        }
        setToolCard(null);
      },
      onNote: (text: string) => {
        if (!isCurrent()) {
          return;
        }
        setErrorCard({ hints: [text], message: "" });
      },
      onProvideAbort: (stop: () => void) => {
        if (!isCurrent()) {
          return;
        }
        abortRef.current = stop;
      },
      onDone: (appended: ChatMessage[]) => {
        if (!isCurrent()) {
          return;
        }
        streamTokenRef.current = 0;
        setStreaming(null);
        abortRef.current = () => undefined;
        setToolCard(null);
        if (appended.length === 0) {
          return;
        }
        const finalMessages = history.concat(appended);
        const hasAssistant = finalMessages.some((entry) => entry.role === "assistant");
        const attempt = titleDirective === true && hasAssistant === true;
        const newTitle = attempt === true && autoTitle !== null ? autoTitle : title;
        if (attempt === true && autoTitle !== null) {
          titleTypingIdRef.current = id;
          titleTypingAtRef.current = Date.now();
        }
        setChat({
          id: id,
          title: newTitle,
          messages: finalMessages,
          autoTitled: attempt === true || autoTitledRef.current === true ? true : undefined,
        });
        persist(id, newTitle, finalMessages, attempt);
      },
      onError: (message: string) => {
        if (!isCurrent()) {
          return;
        }
        streamTokenRef.current = 0;
        setStreaming(null);
        abortRef.current = () => undefined;
        setToolCard(null);
        if (/aborted/i.test(message)) {
          setErrorCard({ hints: browserCanceledHints(), message: message });
          return;
        }
        setErrorCard({ hints: connectionIssueHints(settings.baseUrl), message: message });
      },
      titleDirective: titleDirective,
      onTitle: (chatTitle: string | null) => {
        autoTitle = chatTitle;
      },
    });
  };

  const sendUser = (text: string): void => {
    if (streaming != null) {
      return;
    }
    const trimmed = text.trim();
    if (trimmed === "") {
      return;
    }
    const settings = loadSettings();
    if (activeModel(settings) === "") {
      setErrorCard({ hints: noModelHints(), message: "" });
      return;
    }
    const prior = chat === null ? [] : chat.messages;
    const withUser = prior.concat([{ role: "user", content: trimmed }]);
    const autoTitle = trimmed.length > 48 ? `${trimmed.slice(0, 48)}...` : trimmed;
    const go = (id: string, title: string): void => {
      setErrorCard(null);
      setChat({ id: id, title: title, messages: withUser, autoTitled: chat === null ? undefined : chat.autoTitled });
      goToChat(id);
      persist(id, title, withUser, false);
      runStream(id, title, withUser, settings);
    };
    if (chat !== null) {
      go(chat.id, chat.title);
      return;
    }
    void nextConversationId().then(
      (id) => go(id, autoTitle),
      () => go(`chat-${Date.now()}`, autoTitle),
    );
  };

  const regenerate = (index: number): void => {
    if (chat === null || streaming != null) {
      return;
    }
    const messages = chat.messages;
    if (index <= 0 || index >= messages.length || messages[index - 1].role !== "user") {
      return;
    }
    const settings = loadSettings();
    if (activeModel(settings) === "") {
      return;
    }
    const prior = messages.slice(0, index);
    const id = chat.id;
    const title = chat.title;
    setErrorCard(null);
    setChat({ id: id, title: title, messages: prior, autoTitled: chat.autoTitled });
    persist(id, title, prior, false);
    runStream(id, title, prior, settings);
  };

  const startNewChat = (): void => {
    cancelStream();
    setErrorCard(null);
    setChat(null);
    setSettingsView(false);
    goHome();
  };

  const openConversation = (id: string): void => {
    cancelStream();
    setErrorCard(null);
    setSettingsView(false);
    goToChat(id);
    void getConversation(id).then(
      (found) => {
        if (found != null) {
          setChat({ id: found.id, title: found.title, messages: found.messages, autoTitled: found.autoTitled === true });
        }
      },
      () => void 0,
    );
  };

  const handleThinking = (level: string): void => {
    setThinkingLevel(level);
    void saveSettings({ ...loadSettings(), thinkingLevel: level });
  };

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.altKey && (event.key === "n" || event.key === "N")) {
        startNewChat();
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("keydown", handler);
    };
  }, []);

  const exportConversation = (id: string): void => {
    void getConversation(id).then(
      (found) => {
        if (found != null) {
          downloadConversation(found);
          notify("Chat exported.", <FileDown className="size-4" />, "ok");
        }
      },
      () => void 0,
    );
  };

  const performDeleteChat = (id: string): void => {
    if (chat != null && chat.id === id) {
      cancelStream();
      setChat(null);
      setErrorCard(null);
      goHome();
    }
    void deleteConversation(id).then(
      () => {
        setChatListKey((c) => c + 1);
        notify("Chat deleted.", <Trash className="size-4" />, "bad");
      },
      () => void 0,
    );
  };

  const renameChatById = (id: string, title: string): void => {
    if (chat != null && chat.id === id) {
      setChat({ id: id, title: title, messages: chat.messages, autoTitled: true });
    }
    void renameConversation(id, title).then(
      () => {
        setChatListKey((c) => c + 1);
        notify("Chat renamed.", <Pencil className="size-4" />, "ok");
      },
      () => void 0,
    );
  };

  const togglePinChat = (id: string): void => {
    void togglePin(id).then(
      () => {
        setChatListKey((c) => c + 1);
        void getConversation(id).then(
          (found) => {
            if (found !== undefined) {
              notify(found.pinned === true ? "Chat pinned." : "Chat unpinned.", <Pin className="size-4" />, "ok");
            }
          },
          () => void 0,
        );
      },
      () => void 0,
    );
  };

  const toggleArchiveChat = (id: string): void => {
    void toggleArchive(id).then(
      () => {
        setChatListKey((c) => c + 1);
        void getConversation(id).then(
          (found) => {
            if (found !== undefined) {
              notify(found.archived === true ? "Chat archived." : "Chat unarchived.", <Archive className="size-4" />, "ok");
            }
          },
          () => void 0,
        );
      },
      () => void 0,
    );
  };

  const bumpChats = (): void => {
    setChatListKey((c) => c + 1);
  };

  const freshRef = useRef(chat === null);
  const animAt = useRef(0);

  // App-owned connection state (plan #21): sole source of truth for onboarding.
  // A saved connection -> connected on the very first frame: no card, input present.
  const connectedRef = useRef(loadSettings().connectionTested === true);
  const connectedAtRef = useRef(0);
  const onboardOutAtRef = useRef(0);
  const [connectionKey, setConnectionKey] = useState(0);

  const onConnectionSaved = (): void => {
    connectedRef.current = true;
    connectedAtRef.current = Date.now();
    onboardOutAtRef.current = Date.now();
    animAt.current = Date.now();
    setConnectionKey((c) => c + 1);
  };

  const clearAllChats = (): void => {
    cancelStream();
    setChat(null);
    setErrorCard(null);
    void clearAllConversations().then(
      () => {
        setChatListKey((c) => c + 1);
        notify("All saved chats erased.", <Trash className="size-4" />, "bad");
      },
      () => void 0,
    );
  };

  const freshNow = chat === null;
  if (freshNow !== freshRef.current) {
    freshRef.current = freshNow;
    animAt.current = Date.now();
  }

  return (
    <div className="relative flex h-dvh w-full items-stretch overflow-hidden flex-col md:flex-row bg-background text-foreground">
      <Sidebar
        onToggleSettings={toggleSettings}
        onNewChat={startNewChat}
        onOpenConversation={openConversation}
        onDeleteConversation={(id) => askConfirm("Delete this chat permanently?", "danger", "Yes, delete", () => performDeleteChat(id))}
        onExportConversation={exportConversation}
        onRename={renameChatById}
        onTogglePin={togglePinChat}
        onToggleArchive={toggleArchiveChat}
        currentId={chat === null ? "" : chat.id}
        listKey={chatListKey}
        notify={notify}
        titleTypingId={titleTypingIdRef.current}
        titleTypingAt={titleTypingAtRef.current}
      />
      <ChatPage
        settingsView={settingsView}
        messages={chat === null ? [] : chat.messages}
        streaming={streaming}
        error={errorCard}
        tool={toolCard}
        canStop={streaming != null}
        fresh={chat === null}
        animAt={animAt.current}
        bannerOutAt={animAt.current}
        onboarding={connectedRef.current === false}
        connectedAt={connectedAtRef.current}
        onboardOutAt={onboardOutAtRef.current}
        thinkingLevel={thinkingLevel}
        showReasoning={thinkingLevel !== ""}
        onSend={sendUser}
        onRegenerate={regenerate}
        onStop={() => abortRef.current()}
        onThinking={handleThinking}
        onClose={toggleSettings}
        onCleared={clearAllChats}
        onChatsChanged={bumpChats}
        onAskClear={(onYes) => askConfirm("Delete all chat history permanently?", "danger", "Yes, delete all", onYes)}
        notify={notify}
        onConnectionSaved={onConnectionSaved}
      />
      <ThemeToggle />
      {confirmModal === null ? null : (
        <ConfirmModal
          message={confirmModal.message}
          tone={confirmModal.tone}
          confirmLabel={confirmModal.confirmLabel}
          openAt={confirmAt.current}
          closingAt={confirmModal.closingAt}
          onYes={confirmYes}
          onNo={confirmNo}
        />
      )}
      <Notification toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export { App };
