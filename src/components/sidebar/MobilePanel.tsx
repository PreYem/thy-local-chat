// Narrow-screen conversations panel (fixed full-height overlay): archived/pinned/
// regular sections + section buttons; shares the ChatRow rendering with Sidebar.
import { Settings, Archive, MessageSquareText, Pin, X } from "lucide-react";
import type { Conversation } from "../../lib/storage";
import { ChatRow } from "./ChatRow";
import { SectionLabel } from "./SectionLabel";
import { DropFile } from "../global/DropFile";

const sectionButton =
  "flex w-full shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-foreground transition-colors hover:bg-hover";

function MobilePanel(props: {
  conversations: Conversation[];
  archivedView: boolean;
  currentId: string;
  menuId: string;
  onOpenConversation: (id: string) => void;
  onTogglePin: (id: string) => void;
  onOpenMenu: (id: string, row: HTMLElement) => void;
  onToggleSettings: () => void;
  onToggleArchived: () => void;
  onImportFile: (file: File) => void;
  onClose: () => void;
  titleTypingId: string;
  titleTypingAt: number;
  generating: Record<string, number>;
}) {
  const pinnedList = props.conversations.filter((c) => c.pinned === true).sort((a, b) => (b.pinnedAt ?? 0) - (a.pinnedAt ?? 0));
  const archivedList = props.conversations.filter((c) => c.archived === true);
  const regularList = props.conversations.filter((c) => c.pinned !== true && c.archived !== true);

  const row = (conversation: Conversation, kind: "pinned" | "regular" | "archived") => {
    return (
      <ChatRow
        key={conversation.id}
        conversation={conversation}
        kind={kind}
        active={conversation.id === props.currentId}
        targeted={props.menuId === conversation.id}
        touch={true}
        generatingAt={props.generating[conversation.id] ?? 0}
        typingAt={props.titleTypingId === conversation.id ? props.titleTypingAt : 0}
        onOpen={() => {
          props.onOpenConversation(conversation.id);
        }}
        onPin={() => {
          props.onTogglePin(conversation.id);
        }}
        onOpenMenu={(rowElement: HTMLElement) => {
          props.onOpenMenu(conversation.id, rowElement);
        }}
      />
    );
  };

  return (
    // flex-col is the fix: without it the children were laid out side by side.
    <div
      className="fixed inset-0 z-40 flex h-dvh w-full flex-col gap-2 overflow-hidden bg-sidebar/95 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-[max(0.375rem,env(safe-area-inset-top))] backdrop-blur"
      role="dialog"
      aria-label="Conversations"
    >
      {/* pr-12 keeps the close button clear of the fixed theme toggle in the top-right corner. */}
      <div className="flex shrink-0 items-center justify-between gap-2 pr-12">
        <span className="px-1 text-sm font-semibold text-foreground">Conversations</span>
        <button
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:bg-hover hover:text-foreground"
          type="button"
          aria-label="Close conversations"
          onClick={props.onClose}
        >
          <X className="size-5" />
        </button>
      </div>

      <DropFile label="Import chat file" accept=".json" compact onFile={props.onImportFile} />

      {props.archivedView ? (
        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain">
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
            <div className="flex shrink-0 flex-col rounded-lg border border-border bg-surface p-1.5">
              <SectionLabel icon={<Pin className="size-3" />} label="Pinned" count={pinnedList.length} />
              <div className="flex max-h-40 flex-col gap-1 overflow-y-auto overscroll-contain">
                {pinnedList.map((conversation) => row(conversation, "pinned"))}
              </div>
            </div>
          )}

        <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain rounded-lg border border-border bg-surface p-2">
            {props.conversations.length === 0 ? <p className="px-2 py-1 text-sm text-muted">No conversations yet</p> : null}
            {regularList.length === 0 ? null : (
              <>
                <SectionLabel icon={<MessageSquareText className="size-3" />} label="Your Chat History" />
                {regularList.map((conversation) => row(conversation, "regular"))}
              </>
            )}
          </div>
        </>
      )}

      {/* Same rule as the desktop sidebar: no "Archived chats (0)" button when
          there is nothing archived; the toggle only appears while viewing it. */}
      {props.archivedView || archivedList.length > 0 ? (
        <button
          className={sectionButton}
          type="button"
          aria-label={props.archivedView ? "Show active chats" : "Show archived chats (" + archivedList.length + ")"}
          onClick={props.onToggleArchived}
        >
          {props.archivedView ? (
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

      <button className={sectionButton} type="button" aria-label="Settings" onClick={props.onToggleSettings}>
        <Settings className="size-4" />
        Settings
      </button>
    </div>
  );
}

export { MobilePanel };
