import { FileDown, Pencil, Pin, Archive, Trash } from "lucide-react";
import type { Conversation } from "../lib/storage";

export type MenuState = {
  id: string;
  left: number;
  width: number;
  top: number;
  bottom: number;
  flipUp: boolean;
  rectTop: number;
};

const menuItemClass =
  "flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent";

function ChatMenu(props: {
  state: MenuState;
  conversation: Conversation;
  onExport: () => void;
  onRename: () => void;
  onPin: () => void;
  onArchive: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  return (
    <>
      <div
        className="fixed inset-0 z-30"
        onClick={() => {
          props.onClose();
        }}
      />
      <div
        className="fixed z-40 flex flex-col gap-0.5 rounded-lg border border-border bg-surface p-1 text-xs shadow-xl"
        role="menu"
        style={props.state.flipUp ? { left: props.state.left, width: props.state.width, bottom: props.state.bottom } : { left: props.state.left, width: props.state.width, top: props.state.top }}
      >
        <span
          className={
            "absolute right-3.5 size-2.5 rotate-45 bg-surface " +
            (props.state.flipUp ? "-bottom-1.5 border-b border-r border-border" : "-top-1.5 border-l border-t border-border")
          }
        />
        <div className="truncate border-b border-border px-2 pb-1.5 pt-1 text-muted">
          Actions for <span className="font-medium text-foreground">{props.conversation.title}</span>
        </div>
        <button
          className={menuItemClass}
          type="button"
          role="menuitem"
          onClick={() => {
            props.onExport();
            props.onClose();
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
            props.onRename();
            props.onClose();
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
            props.onPin();
            props.onClose();
          }}
        >
          <Pin className="size-3.5" />
          {props.conversation.pinned === true ? "Unpin" : "Pin"}
        </button>
        <button
          className={menuItemClass}
          type="button"
          role="menuitem"
          onClick={() => {
            props.onArchive();
            props.onClose();
          }}
        >
          <Archive className="size-3.5" />
          {props.conversation.archived === true ? "Unarchive" : "Archive"}
        </button>
        <div className="my-0.5 h-px bg-border" />
        <button
          className="flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-rose-600 transition-colors hover:bg-hover dark:text-rose-400"
          type="button"
          role="menuitem"
          onClick={() => {
            props.onDelete();
            props.onClose();
          }}
        >
          <Trash className="size-3.5" />
          Delete permanently
        </button>
      </div>
    </>
  );
}

export { ChatMenu };
