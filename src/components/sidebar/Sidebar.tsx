// Desktop sidebar panel: loads conversation list from storage, renders pinned/
// regular/archived sections with ChatRow rows, hosts ChatMenu popup placement,
// import/export buttons, settings shortcut, and delegates to MobilePanel on narrow screens.
import { useState, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { listConversations } from "../../lib/storage";
import type { Conversation } from "../../lib/storage";
import { importConversationFile } from "../../lib/importConversation";
import { Menu, SquarePlus, Settings, Archive, MessageSquareText, Pin, CircleCheck, TriangleAlert } from "lucide-react";
import type { MenuState } from "./ChatMenu";
import { ChatMenu } from "./ChatMenu";
import { ChatImport } from "./ChatImport";
import { ChatRow } from "./ChatRow";
import { MobilePanel } from "./MobilePanel";
import { RenameChatModal } from "./RenameChatModal";
import { MODAL_ANIM_MS } from "../global/ConfirmModal";
import { Footer } from "./Footer";
import { SectionLabel } from "./SectionLabel";

const MENU_HEIGHT = 250;

function Sidebar(props: {
  onToggleSettings: () => void;
  onNewChat: () => void;
  onOpenConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onExportConversation: (id: string) => void;
  onRename: (id: string, title: string) => void;
  onTogglePin: (id: string) => void;
  onToggleArchive: (id: string) => void;
  currentId: string;
  listKey: number;
  notify: (text: string, icon: ReactNode, tone: string) => void;
  titleTypingId: string;
  titleTypingAt: number;
  generating: Record<string, number>;
}) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [renameState, setRenameState] = useState<{ id: string; openAt: number; closingAt: number } | null>(null);
  const renameRef = useRef<{ id: string; openAt: number; closingAt: number } | null>(null);
  const [listRefresh, setListRefresh] = useState(0);
  const [archivedView, setArchivedView] = useState(false);
  const [narrow, setNarrow] = useState(window.matchMedia("(max-width: 767px)").matches);
  const [listOpen, setListOpen] = useState(false);

  useEffect(() => {
    void listConversations().then(
      (all) => {
        setConversations(all);
        if (archivedView && all.every((c) => c.archived !== true)) {
          setArchivedView(false);
        }
      },
      () => {
        setConversations([]);
      },
    );
  }, [props.listKey, listRefresh]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const onChange = (event: { matches: boolean }) => {
      setNarrow(event.matches);
      if (event.matches === false) {
        setListOpen(false);
      }
    };
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
    };
  }, []);

  useEffect(() => {
    if (menu === null) {
      return;
    }
    const close = () => {
      setMenu(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [menu]);

  useEffect(() => {
    if (listOpen === false) {
      return;
    }
    const close = () => {
      setListOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && renameState === null) {
        close();
      }
    };
    window.addEventListener("keydown", onKey);

    // Lock page scroll behind the mobile panel.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [listOpen, renameState === null]);

  const openMenu = (id: string, row: HTMLElement) => {
    if (menu !== null && menu.id === id) {
      setMenu(null);
      return;
    }
    const rect = row.getBoundingClientRect();
    const flipUp = rect.bottom + MENU_HEIGHT > window.innerHeight;
    setMenu({
      id,
      left: rect.left,
      width: rect.width,
      top: rect.bottom + 6,
      bottom: window.innerHeight - rect.top + 6,
      flipUp,
      rectTop: rect.top,
    });
  };

  const menuConversation = menu === null ? null : (conversations.find((c) => c.id === menu.id) ?? null);
  const renamingConversation = renameState === null ? null : (conversations.find((c) => c.id === renameState.id) ?? null);
  renameRef.current = renameState;

  const closeRename = (): void => {
    if (renameState === null || renameState.closingAt !== 0) {
      return;
    }
    const closingAt = Date.now();
    setRenameState({ id: renameState.id, openAt: renameState.openAt, closingAt });
    window.setTimeout(() => {
      if (renameRef.current !== null && renameRef.current.closingAt === closingAt) {
        setRenameState(null);
      }
    }, MODAL_ANIM_MS);
  };

  const pinnedList = conversations.filter((c) => c.pinned === true).sort((a, b) => (b.pinnedAt ?? 0) - (a.pinnedAt ?? 0));
  const archivedList = conversations.filter((c) => c.archived === true);
  const regularList = conversations.filter((c) => c.pinned !== true && c.archived !== true);

  const importResult = (message: string): void => {
    if (message === "") {
      props.notify("Conversation imported.", <CircleCheck className="size-4" />, "ok");
    } else {
      props.notify(message, <TriangleAlert className="size-4" />, "bad");
    }
  };

  const row = (conversation: Conversation, kind: "pinned" | "regular" | "archived") => {
    return (
      <ChatRow
        key={conversation.id}
        conversation={conversation}
        kind={kind}
        active={conversation.id === props.currentId}
        targeted={menu !== null && menu.id === conversation.id}
        touch={narrow}
        generatingAt={props.generating[conversation.id] ?? 0}
        typingAt={props.titleTypingId === conversation.id ? props.titleTypingAt : 0}
        onOpen={() => {
          props.onOpenConversation(conversation.id);
        }}
        onPin={() => {
          props.onTogglePin(conversation.id);
        }}
        onOpenMenu={(rowElement: HTMLElement) => {
          openMenu(conversation.id, rowElement);
        }}
      />
    );
  };

  const menuOverlay =
    menu !== null && menuConversation !== null ? (
      <ChatMenu
        state={menu}
        conversation={menuConversation}
        onExport={() => {
          props.onExportConversation(menu.id);
        }}
        onRename={() => {
          setRenameState({ id: menu.id, openAt: Date.now(), closingAt: 0 });
        }}
        onPin={() => {
          props.onTogglePin(menu.id);
        }}
        onArchive={() => {
          props.onToggleArchive(menu.id);
        }}
        onDelete={() => {
          props.onDeleteConversation(menu.id);
        }}
        onClose={() => {
          setMenu(null);
        }}
      />
    ) : null;

  const renameOverlay =
    renameState !== null && renamingConversation !== null ? (
      <RenameChatModal
        currentTitle={renamingConversation.title}
        openAt={renameState.openAt}
        closingAt={renameState.closingAt}
        initialId={renameState.id}
        onCommit={(title) => {
          props.onRename(renameState.id, title);
          closeRename();
        }}
        onCancel={closeRename}
      />
    ) : null;

  if (narrow) {
    return (
      <>
        {/* Safe-area padding keeps the header clear of notches and rounded corners. */}
        <header className="shrink-0 w-full flex items-center gap-2 border-b border-border bg-sidebar py-1.5 pl-[max(0.75rem,env(safe-area-inset-left))] pr-14 pt-[max(0.375rem,env(safe-area-inset-top))] sm:gap-3">
          <img className="size-7 shrink-0 rounded-md" src="/thy_local_chat_logo.png" alt="Thy Local Chat logo" />
          {/* Title takes the leftover space and truncates instead of pushing buttons off-screen. */}
          <span className="min-w-0 flex-1 truncate text-[0.95rem] font-semibold tracking-tight text-foreground">Thy Local Chat</span>
          <button
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-surface text-sm text-foreground transition-colors hover:bg-hover min-[480px]:w-auto min-[480px]:px-3"
            type="button"
            aria-label="New chat"
            onClick={props.onNewChat}
          >
            <SquarePlus className="size-5 min-[480px]:size-4" />
            <span className="hidden min-[480px]:inline">New chat</span>
          </button>
          <button
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:bg-hover hover:text-foreground"
            type="button"
            aria-label="Conversations menu"
            aria-expanded={listOpen}
            onClick={() => {
              setListOpen((open) => !open);
            }}
          >
            <Menu className="size-5" />
          </button>
        </header>
        {listOpen ? (
          <MobilePanel
            conversations={conversations}
            archivedView={archivedView}
            currentId={props.currentId}
            menuId={menu === null ? "" : menu.id}
            titleTypingId={props.titleTypingId}
            titleTypingAt={props.titleTypingAt}
            generating={props.generating}
            onOpenConversation={props.onOpenConversation}
            onTogglePin={props.onTogglePin}
            onOpenMenu={openMenu}
            onToggleSettings={() => {
              if (listOpen) {
                setListOpen(false);
              }
              props.onToggleSettings();
            }}
            onToggleArchived={() => {
              setArchivedView((viewed) => !viewed);
            }}
            onImportFile={(file) => {
              void importConversationFile(file).then(
                (message) => {
                  importResult(message);
                  if (message === "") {
                    setListRefresh((c) => c + 1);
                  }
                },
                () => {
                  props.notify("Import failed - the file could not be read.", <TriangleAlert className="size-4" />, "bad");
                },
              );
            }}
            onClose={() => {
              setListOpen(false);
            }}
          />
        ) : null}
        {menuOverlay}
        {renameOverlay}
      </>
    );
  }

  return (
    <>
      {/* Slightly narrower on tablets so the chat area keeps room. */}
      <aside className="flex h-full w-75 min-w-75 max-w-75 shrink-0 flex-col gap-3 border-r border-border bg-sidebar p-3">
        <div className="flex items-center gap-2 px-2 py-1">
          <img className="size-6 shrink-0 rounded-md" src="/thy_local_chat_logo.png" alt="Thy Local Chat logo" />
          <span className="min-w-0 truncate text-[0.95rem] font-semibold tracking-tight text-foreground">Thy Local Chat</span>
        </div>

        <button
          className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors hover:bg-hover hover:text-accent"
          type="button"
          onClick={props.onNewChat}
        >
          <SquarePlus className="size-4" />
          New chat
        </button>

        <ChatImport
          onImported={() => {
            setListRefresh((c) => c + 1);
          }}
          onResult={importResult}
        />

        {archivedView ? (
          <div className="thin-scroll flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overflow-x-hidden rounded-lg border border-border bg-surface p-2">
            {archivedList.length === 0 ? (
              <p className="px-2 py-1 text-sm text-muted">No archived conversations</p>
            ) : (
              <>
                <SectionLabel icon={<Archive className="size-3" />} label="Archived" count={archivedList.length} />
                {archivedList.map((conversation) => row(conversation, "archived"))}
              </>
            )}
          </div>
        ) : (
          <>
            {pinnedList.length === 0 ? null : (
              <div className="flex shrink-0 flex-col rounded-lg border border-border bg-surface p-1">
                <SectionLabel icon={<Pin className="size-3 rotate-45 fill-current" />} label="Pinned" count={pinnedList.length} />
                <div className="thin-scroll flex max-h-44 flex-col gap-0.5 overflow-y-auto overflow-x-hidden">
                  {pinnedList.map((conversation) => row(conversation, "pinned"))}
                </div>
              </div>
            )}

            <div className="thin-scroll flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overflow-x-hidden">
              {conversations.length === 0 ? <p className="px-2 py-1 text-sm text-muted">No conversations yet</p> : null}

              {regularList.length === 0 ? null : (
                <>
                  <SectionLabel icon={<MessageSquareText className="size-3" />} label="Your Chat History" />
                  {regularList.map((conversation) => row(conversation, "regular"))}
                </>
              )}
            </div>
          </>
        )}

        {/* The archived toggle only exists once there is something to archive,
            or while the archive view is open (to switch back to active chats). */}
        {archivedView || archivedList.length > 0 ? (
          <button
            className="flex w-full shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors hover:bg-hover"
            type="button"
            aria-label={archivedView ? "Show active chats" : "Show archived chats (" + archivedList.length + ")"}
            onClick={() => {
              setArchivedView((viewed) => !viewed);
            }}
          >
            {archivedView ? (
              <>
                <MessageSquareText className="size-4" />
                Active chats
              </>
            ) : (
              <>
                <Archive className="size-4" />
                Archived chats ({archivedList.length})
              </>
            )}
          </button>
        ) : null}

        <button
          className="flex w-full shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors hover:bg-hover"
          type="button"
          aria-label="Settings"
          onClick={props.onToggleSettings}
        >
          <Settings className="size-4" />
          Settings
        </button>

        <Footer />
      </aside>
      {menuOverlay}
      {renameOverlay}
    </>
  );
}

export { Sidebar };
