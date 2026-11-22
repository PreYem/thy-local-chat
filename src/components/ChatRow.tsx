import { MessageSquareText, Pin, Archive, MoreHorizontal } from "lucide-react";
import type { Conversation } from "../lib/storage";

function ChatRow(props: {
  conversation: Conversation;
  kind: "pinned" | "regular" | "archived";
  active: boolean;
  targeted: boolean;
  touch: boolean;
  onOpen: () => void;
  onArchive: () => void;
  onOpenMenu: (row: HTMLElement) => void;
}) {
  const rowClass =
    "group flex items-center rounded-md transition-colors " +
    (props.targeted
      ? "bg-hover text-foreground ring-1 ring-muted"
      : props.active
        ? "bg-hover text-foreground shadow-[inset_2px_0_0_var(--primary)]"
        : "text-muted hover:bg-hover hover:text-foreground");

  const dotsClass =
    "mr-1 flex shrink-0 cursor-pointer items-center justify-center rounded-md transition-opacity hover:text-foreground focus-visible:opacity-100 " +
    (props.touch
      ? "size-10 opacity-100 "
      : "p-1 ") +
    (props.targeted ? "text-foreground opacity-100" : props.active ? "text-muted opacity-100" : props.touch ? "" : "text-muted opacity-0 group-hover:opacity-100");

  const leadingIcon =
    props.kind === "pinned" ? (
      <Pin className="size-3.5 shrink-0" />
    ) : props.kind === "archived" ? (
      <Archive className="size-3.5 shrink-0" />
    ) : (
      <MessageSquareText className="size-3.5 shrink-0" />
    );

  return (
    <div key={props.conversation.id} className={rowClass}>
      <button
        className={
          "flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm " +
          (props.active ? "font-medium" : "")
        }
        type="button"
        title={props.conversation.title}
        aria-current={props.active ? "true" : undefined}
        onClick={() => {
          props.onOpen();
        }}
      >
        {leadingIcon}
        <span className="truncate">{props.conversation.title}</span>
      </button>
      <button
        className={
          "mr-1 flex shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors text-muted hover:bg-hover hover:text-foreground " +
          (props.touch ? "size-10" : "p-1")
        }
        type="button"
        title={props.kind === "archived" ? "Unarchive chat" : "Archive chat"}
        aria-label={props.kind === "archived" ? "Unarchive chat" : "Archive chat"}
        onClick={() => {
          props.onArchive();
        }}
      >
        <Archive className="size-3.5" />
      </button>
      <button
        className={dotsClass}
        type="button"
        aria-label={"Actions for " + props.conversation.title}
        aria-haspopup="menu"
        aria-expanded={props.targeted}
        onClick={(event) => {
          const row = event.currentTarget.parentElement;
          if (row !== null) {
            props.onOpenMenu(row);
          }
        }}
      >
        <MoreHorizontal className={props.touch ? "size-4.5" : "size-4"} />
      </button>
    </div>
  );
}

export { ChatRow };
