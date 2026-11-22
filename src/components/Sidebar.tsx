import { useState, useEffect } from "react";
import { listConversations } from "../lib/storage";
import type { Conversation } from "../lib/storage";
import { MessageSquareText, SquarePlus, Settings, MoreHorizontal, Trash, Pencil, Pin, Archive, FileDown } from "lucide-react";
import { RenamePrompt } from "./RenamePrompt";
import { ChatImport } from "./ChatImport";

const menuItemClass =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent";

const MENU_HEIGHT = 250;

type MenuState = {
  id: string;
  left: number;
  width: number;
  top: number;
  bottom: number;
  flipUp: boolean;
  rectTop: number;
};

type RowKind = "pinned" | "regular" | "archived";

function SectionLabel(props: { icon: React.ReactNode; label: string; count?: number }) {
  return (
    <div className="flex items-center gap-1.5 px-2 pb-1 pt-1 text-[11px] font-medium uppercase tracking-wide text-muted">
      {props.icon}
      <span>{props.label}</span>
      {props.count !== undefined ? <span className="ml-auto rounded-full bg-hover px-1.5 py-px text-[10px]">{props.count}</span> : null}
    </div>
  );
}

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
}) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [renaming, setRenaming] = useState<MenuState | null>(null);
  const [listRefresh, setListRefresh] = useState(0);
  const [archivedView, setArchivedView] = useState(false);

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
  const renamingConversation = renaming === null ? null : (conversations.find((c) => c.id === renaming.id) ?? null);

  const pinnedList = conversations.filter((c) => c.pinned === true).sort((a, b) => (b.pinnedAt ?? 0) - (a.pinnedAt ?? 0));
  const archivedList = conversations.filter((c) => c.archived === true);
  const regularList = conversations.filter((c) => c.pinned !== true && c.archived !== true);

  const conversationRow = (conversation: Conversation, kind: RowKind) => {
    const active = conversation.id === props.currentId;
    const targeted = menu !== null && menu.id === conversation.id;

    const rowClass =
      "group flex items-center rounded-md transition-colors " +
      (targeted
        ? "bg-hover text-foreground ring-1 ring-muted"
        : active
          ? "bg-hover text-foreground shadow-[inset_2px_0_0_var(--primary)]"
          : "text-muted hover:bg-hover hover:text-foreground");

    const dotsClass =
      "mr-1 flex shrink-0 cursor-pointer items-center rounded-md p-1 transition-opacity hover:text-foreground focus-visible:opacity-100 " +
      (targeted ? "text-foreground opacity-100" : active ? "text-muted opacity-100" : "text-muted opacity-0 group-hover:opacity-100");

    const leadingIcon =
      kind === "pinned" ? (
        <Pin className="size-3.5 shrink-0" />
      ) : kind === "archived" ? (
        <Archive className="size-3.5 shrink-0" />
      ) : (
        <MessageSquareText className="size-3.5 shrink-0" />
      );

    return (
      <div key={conversation.id} className={rowClass}>
        <button
          className={
            "flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm " + (active ? "font-medium" : "")
          }
          type="button"
          title={conversation.title}
          aria-current={active ? "true" : undefined}
          onClick={() => {
            props.onOpenConversation(conversation.id);
          }}
        >
          {leadingIcon}
          <span className="truncate">{conversation.title}</span>
        </button>
        <button
          className="mr-1 flex shrink-0 cursor-pointer items-center rounded-md p-1 transition-colors text-muted hover:bg-hover hover:text-foreground"
          type="button"
          title={kind === "archived" ? "Unarchive chat" : "Archive chat"}
          aria-label={kind === "archived" ? "Unarchive chat" : "Archive chat"}
          onClick={() => {
            props.onToggleArchive(conversation.id);
          }}
        >
          <Archive className="size-3.5" />
        </button>
        <button
          className={dotsClass}
          type="button"
          aria-label={"Actions for " + conversation.title}
          aria-haspopup="menu"
          aria-expanded={targeted}
          onClick={(event) => {
            const row = event.currentTarget.parentElement;
            if (row !== null) {
              openMenu(conversation.id, row);
            }
          }}
        >
          <MoreHorizontal className="size-4" />
        </button>
      </div>
    );
  };

  return (
    <aside className="flex h-full w-64 shrink-0 flex-col gap-3 border-r border-border bg-sidebar p-3">
      <div className="flex items-center gap-2 px-2 py-1">
        <img className="size-6 rounded-md" src="/thy_local_chat_logo.png" alt="Thy Local Chat logo" />
        <span className="font-semibold text-foreground">Thy Local Chat</span>
      </div>

      <button
        className="flex w-full cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors hover:bg-hover"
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
      />

      {archivedView ? (
        <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
          {archivedList.length === 0 ? (
            <p className="px-2 py-1 text-sm text-muted">No archived conversations</p>
          ) : (
            <>
              <SectionLabel icon={<Archive className="size-3" />} label="Archived" count={archivedList.length} />
              {archivedList.map((conversation) => conversationRow(conversation, "archived"))}
            </>
          )}
        </div>
      ) : (
        <>
          {pinnedList.length === 0 ? null : (
            <div className="flex shrink-0 flex-col rounded-lg border border-border bg-surface p-1">
              <SectionLabel icon={<Pin className="size-3" />} label="Pinned" count={pinnedList.length} />
              <div className="flex max-h-44 flex-col gap-0.5 overflow-y-auto">
                {pinnedList.map((conversation) => conversationRow(conversation, "pinned"))}
              </div>
            </div>
          )}

          <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
            {conversations.length === 0 ? <p className="px-2 py-1 text-sm text-muted">No conversations yet</p> : null}

            {regularList.length === 0 ? null : (
              <>
                <SectionLabel icon={<MessageSquareText className="size-3" />} label="Your Chat History" />
                {regularList.map((conversation) => conversationRow(conversation, "regular"))}
              </>
            )}
          </div>
        </>
      )}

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

      <button
        className="flex w-full shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors hover:bg-hover"
        type="button"
        aria-label="Settings"
        onClick={props.onToggleSettings}
      >
        <Settings className="size-4" />
        Settings
      </button>

      {renaming !== null && renamingConversation !== null ? (
        <RenamePrompt
          left={renaming.left}
          top={renaming.rectTop}
          width={renaming.width}
          currentTitle={renamingConversation.title}
          onCommit={(title) => {
            props.onRename(renaming.id, title);
            setRenaming(null);
          }}
          onCancel={() => {
            setRenaming(null);
          }}
        />
      ) : null}

      {menu !== null && menuConversation !== null ? (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={() => {
              setMenu(null);
            }}
          />
          <div
            className="fixed z-40 flex flex-col gap-0.5 rounded-lg border border-border bg-surface p-1 text-xs shadow-xl"
            role="menu"
            style={menu.flipUp ? { left: menu.left, width: menu.width, bottom: menu.bottom } : { left: menu.left, width: menu.width, top: menu.top }}
          >
            <span
              className={
                "absolute right-3.5 size-2.5 rotate-45 bg-surface " +
                (menu.flipUp ? "-bottom-1.5 border-b border-r border-border" : "-top-1.5 border-l border-t border-border")
              }
            />
            <div className="truncate border-b border-border px-2 pb-1.5 pt-1 text-muted">
              Actions for <span className="font-medium text-foreground">{menuConversation.title}</span>
            </div>
            <button
              className={menuItemClass}
              type="button"
              role="menuitem"
              onClick={() => {
                props.onExportConversation(menuConversation.id);
                setMenu(null);
              }}
            >
              <FileDown className="size-3.5" />
              Export JSON
            </button>
            <button
              className={menuItemClass}
              type="button"
              role="menuitem"
              onClick={() => {
                setRenaming(menu);
                setMenu(null);
              }}
            >
              <Pencil className="size-3.5" />
              Rename
            </button>
            <button
              className={menuItemClass}
              type="button"
              role="menuitem"
              onClick={() => {
                props.onTogglePin(menuConversation.id);
                setMenu(null);
              }}
            >
              <Pin className="size-3.5" />
              {menuConversation.pinned === true ? "Unpin" : "Pin"}
            </button>
            <button
              className={menuItemClass}
              type="button"
              role="menuitem"
              onClick={() => {
                props.onToggleArchive(menuConversation.id);
                setMenu(null);
              }}
            >
              <Archive className="size-3.5" />
              {menuConversation.archived === true ? "Unarchive" : "Archive"}
            </button>
            <div className="my-0.5 h-px bg-border" />
            <button
              className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-rose-600 transition-colors hover:bg-hover dark:text-rose-400"
              type="button"
              role="menuitem"
              onClick={() => {
                props.onDeleteConversation(menuConversation.id);
                setMenu(null);
              }}
            >
              <Trash className="size-3.5" />
              Delete permanently
            </button>
          </div>
        </>
      ) : null}
    </aside>
  );
}

export { Sidebar };
