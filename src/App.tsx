// Sole state holder of the app: conversations/chat view, per-id stream maps
// (streams/toolCards), abort + title + toast refs, connection/onboarding stamps
// (App-owned refs driving negative-animationDelay resumes), persist() writes, and
// wiring of ChatPage + Sidebar. Split candidate (>300 lines): see plan #25 step 3.
import { useState, useEffect, useRef } from "react";
import type { ChatMessage } from "./lib/llmClient";
import { connectionIssueHints, pickModel, listModels } from "./lib/llmClient";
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
import { requestTitle } from "./lib/autoRename";
import { downloadConversation } from "./lib/exportMd";
import type { SearchResult } from "./lib/webSearch";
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
  provider: string;
  results: SearchResult[];
};

function App() {
  const [chat, setChat] = useState<ChatRecord | null>(null);
  const [streams, setStreams] = useState<Record<string, StreamInfo>>({});
  const [errorCard, setErrorCard] = useState<ErrorInfo | null>(null);
  const [toolCards, setToolCards] = useState<Record<string, ToolInfo>>({});
  const abortRefs = useRef<Map<string, () => void>>(new Map());
  const streamTokenRefs = useRef<Record<string, number>>({});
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

  const cancelStreamFor = (id: string): void => {
    if (id === "") {
      return;
    }
    streamTokenRefs.current[id] = 0;
    const stop = abortRefs.current.get(id);
    abortRefs.current.set(id, () => void 0);
    if (stop != null) {
      try {
        stop();
      } catch {
        // ignore abort errors
      }
    }
    setStreams((map) => {
      const next = { ...map };
      delete next[id];
      return next;
    });
    setToolCards((map) => {
      const next = { ...map };
      delete next[id];
      return next;
    });
  };

  const stopCurrentStream = (): void => {
    const id = chatIdRef.current;
    if (id === "") {
      return;
    }
    const stop = abortRefs.current.get(id);
    if (stop != null) {
      void stop();
    }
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
        setErrorCard(null);
        setChat(null);
        return;
      }
      const id = decodeURIComponent(match[1]);
      if (id === chatIdRef.current) {
        return;
      }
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
  const [searchProvider, setSearchProvider] = useState(loadSettings().searchProvider);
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
    streamTokenRefs.current[id] = streamId;
    const isCurrent = (): boolean => streamTokenRefs.current[id] === streamId;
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
      maxInputTokens: settings.maxInputTokens,
      maxThinkingTokens: settings.maxThinkingTokens,
      history: history,
      searchProvider: settings.searchProvider,
      searxngUrl: settings.searxngUrl,
      thinkingLevel: thinkingLevel,
      onPaint: (reasoning: string, content: string) => {
        if (!isCurrent()) {
          return;
        }
        setStreams((map) => {
          const next = { ...map };
          next[id] = { id: streamId, reasoning: reasoning, content: content };
          return next;
        });
      },
      onTool: (query: string) => {
        if (!isCurrent()) {
          return;
        }
        setToolCards((map) => {
          const next = { ...map };
          next[id] = { query: query, provider: settings.searchProvider, results: [] };
          return next;
        });
      },
      onToolDone: (results: SearchResult[], failedSearch: boolean, hints: string[], provider: string, query: string) => {
        if (!isCurrent()) {
          return;
        }
        if (failedSearch) {
          if (chatIdRef.current === id) {
            setErrorCard({ hints: hints, message: "The web search call failed." });
          }
        }
        setToolCards((map) => {
          const next = { ...map };
          const current = next[id];
          if (current != null) {
            next[id] = { query: current.query === "" ? query : current.query, provider: provider === "" ? current.provider : provider, results: results };
          }
          return next;
        });
      },
      onNote: (text: string) => {
        if (!isCurrent()) {
          return;
        }
        if (chatIdRef.current === id) {
          setErrorCard({ hints: [text], message: "" });
        }
      },
      onProvideAbort: (stop: () => void) => {
        if (!isCurrent()) {
          return;
        }
        abortRefs.current.set(id, stop);
      },
      onDone: (appended: ChatMessage[]) => {
        if (!isCurrent()) {
          return;
        }
        streamTokenRefs.current[id] = 0;
        setStreams((map) => {
          const next = { ...map };
          delete next[id];
          return next;
        });
        abortRefs.current.set(id, () => void 0);
        setToolCards((map) => {
          const next = { ...map };
          delete next[id];
          return next;
        });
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
        if (chatIdRef.current === id) {
          setChat({
            id: id,
            title: newTitle,
            messages: finalMessages,
            autoTitled: attempt === true || autoTitledRef.current === true ? true : undefined,
          });
        }
        persist(id, newTitle, finalMessages, attempt);
        if (attempt === true && autoTitle === null) {
          // The model ignored the inline TITLE directive - try one dedicated tiny call.
          const userText = history.length > 0 ? history[history.length - 1].content ?? "" : "";
          const assistantText = appended
            .filter((entry) => entry.role === "assistant")
            .map((entry) => entry.content ?? "")
            .join("\n");
          void requestTitle(settings.baseUrl, settings.apiKey, activeModel(settings), userText, assistantText).then(
            (lateTitle: string | null) => {
              if (lateTitle === null) {
                return;
              }
              titleTypingIdRef.current = id;
              titleTypingAtRef.current = Date.now();
              persist(id, lateTitle, finalMessages, true);
              if (chatIdRef.current === id) {
                setChat({
                  id: id,
                  title: lateTitle,
                  messages: finalMessages,
                  autoTitled: true,
                });
              }
            },
            () => void 0,
          );
        }
      },
      onError: (message: string) => {
        if (!isCurrent()) {
          return;
        }
        streamTokenRefs.current[id] = 0;
        setStreams((map) => {
          const next = { ...map };
          delete next[id];
          return next;
        });
        abortRefs.current.set(id, () => void 0);
        setToolCards((map) => {
          const next = { ...map };
          delete next[id];
          return next;
        });
        if (chatIdRef.current !== id) {
          return;
        }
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
    if (chat !== null && streams[chat.id] != null) {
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
    const autoTitle = trimmed.length > 200 ? trimmed.slice(0, 200).trim() : trimmed;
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
    if (chat === null || streams[chat.id] != null) {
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
    setErrorCard(null);
    setChat(null);
    setSettingsView(false);
    goHome();
  };

  const openConversation = (id: string): void => {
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

  const handleSearch = (provider: string): void => {
    setSearchProvider(provider);
    void saveSettings({ ...loadSettings(), searchProvider: provider });
  };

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
      cancelStreamFor(id);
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
  // Plan #27 item 1: the silent launch probe of the saved endpoint failed -> the
  // setup menu comes back instead of leaving a dead chat painted.
  const [launchProbeFailed, setLaunchProbeFailed] = useState(false);

  const onConnectionSaved = (): void => {
    connectedRef.current = true;
    connectedAtRef.current = Date.now();
    onboardOutAtRef.current = Date.now();
    animAt.current = Date.now();
    setLaunchProbeFailed(false);
    setConnectionKey((c) => c + 1);
  };

  // Saved connection: warm the llmClient model-list cache at load so the model
  // name under the input and the send guard have a value after a page refresh,
  // AND silently probe the endpoint (plan #27 item 1): the chat paints on the
  // very first frame, then a failed probe flips the UI back to the setup menu
  // instead of leaving a dead chat. NEVER touches connectionTested - the saved
  // URL/key stay visible and editable in the card.
  useEffect(() => {
    if (connectedRef.current === false) {
      return;
    }
    const saved = loadSettings();
    if (saved.baseUrl === "") {
      return;
    }
    void listModels(saved.baseUrl, saved.apiKey).then(
      () => void 0,
      () => {
        setLaunchProbeFailed(true);
      },
    );
  }, []);

  const clearAllChats = (): void => {
    cancelStreamFor(chatIdRef.current);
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

  // id -> stream start stamp, for the sidebar "still generating" spinner.
  const generatingByStream: Record<string, number> = {};
  for (const streamId in streams) {
    generatingByStream[streamId] = streams[streamId].id;
  }

  const viewedStream = chat === null || streams[chat.id] == null ? null : streams[chat.id];
  const statusText =
    viewedStream === null
      ? ""
      : viewedStream.content !== ""
        ? ""
        : viewedStream.reasoning !== ""
          ? "Thinking"
          : "Reading the prompt";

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
        generating={generatingByStream}
        titleTypingId={titleTypingIdRef.current}
        titleTypingAt={titleTypingAtRef.current}
      />
      <ChatPage
        settingsView={settingsView}
        messages={chat === null ? [] : chat.messages}
        streaming={chat !== null && streams[chat.id] != null ? streams[chat.id] : null}
        error={errorCard}
        tool={chat !== null && toolCards[chat.id] != null ? toolCards[chat.id] : null}
        canStop={chat !== null && streams[chat.id] != null}
        status={statusText}
        statusAt={viewedStream === null ? 0 : viewedStream.id}
        fresh={chat === null}
        animAt={animAt.current}
        bannerOutAt={animAt.current}
        onboarding={connectedRef.current === false || launchProbeFailed}
        probeFailed={launchProbeFailed}
        connectedAt={connectedAtRef.current}
        onboardOutAt={onboardOutAtRef.current}
        thinkingLevel={thinkingLevel}
        searchProvider={searchProvider}
        onSearch={handleSearch}
        onSend={sendUser}
        onRegenerate={regenerate}
        onStop={stopCurrentStream}
        onThinking={handleThinking}
        onClose={toggleSettings}
        onCleared={clearAllChats}
        onChatsChanged={bumpChats}
        onAskClear={(onYes) => askConfirm("Delete all chat history permanently?", "danger", "Yes, delete all", onYes)}
        onAskReset={(onYes) =>
          askConfirm(
            "Complete reset erases ALL saved chats and ALL settings, then refreshes the page. This cannot be undone.",
            "danger",
            "Yes, reset everything",
            onYes,
          )
        }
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
