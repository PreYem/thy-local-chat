// Rename modal: edit field over the conversation title (MAX_TITLE_LENGTH 100, warn
// near the limit), reuses ConfirmModal's open/close animation timing constants.
import { useEffect, useRef, useState } from "react";
import { Pencil, X } from "lucide-react";
import { MODAL_ANIM_MS } from "../global/ConfirmModal";

const MAX_TITLE_LENGTH = 100;
const WARN_AT = 80;

export function RenameChatModal(props: {
  currentTitle: string;
  openAt: number;
  closingAt: number;
  initialId?: string;
  onCommit: (title: string) => void;
  onCancel: () => void;
}) {
  const done = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(props.currentTitle);

  useEffect(() => {
    const node = textareaRef.current;
    if (node !== null) {
      node.focus();
      node.select();
    }
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        props.onCancel();
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("keydown", handler);
    };
  }, []);

  const commit = (): void => {
    if (done.current || props.closingAt !== 0) {
      return;
    }
    done.current = true;
    const title = value.trim();
    if (title !== "" && value.length <= MAX_TITLE_LENGTH && title !== props.currentTitle) {
      props.onCommit(title);
    } else {
      props.onCancel();
    }
  };

  const cancel = (): void => {
    if (done.current || props.closingAt !== 0) {
      return;
    }
    done.current = true;
    props.onCancel();
  };

  const closing = props.closingAt !== 0;
  const elapsed = Math.min(Date.now() - (closing ? props.closingAt : props.openAt), MODAL_ANIM_MS);
  const animStyle = { animationDuration: `${MODAL_ANIM_MS}ms`, animationDelay: `-${elapsed}ms` };
  const overLimit = value.length > MAX_TITLE_LENGTH;
  const atLimit = value.length >= MAX_TITLE_LENGTH;
  const nearLimit = !atLimit && value.length >= WARN_AT;
  const saveDisabled = value.trim() === "" || value.trim() === props.currentTitle || overLimit;

  const counterClass =
    "text-xs tabular-nums transition-colors " +
    (atLimit ? "text-red-600 dark:text-rose-400" : nearLimit ? "text-amber-600 dark:text-amber-400" : "text-muted");

  return (
    <div
      ref={backdropRef}
      className={"fixed inset-0 z-55 flex items-center justify-center bg-background/90 p-4  " + (closing ? "thy-banner-fade" : "thy-modal-backdrop")}
      style={animStyle}
      onClick={(event) => {
        if (event.target === backdropRef.current) {
          cancel();
        }
      }}
    >
      <div
        className={
          "flex w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-surface text-base shadow-2xl ring-1 ring-black/5 dark:ring-white/5 " +
          (closing ? "thy-modal-close" : "thy-modal-open")
        }
        style={animStyle}
        role="dialog"
        aria-label="Rename conversation"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-start gap-3 px-6 pt-6">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-hover text-foreground">
            <Pencil className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold leading-tight text-foreground">Rename conversation</h2>
            <p className="mt-0.5 text-sm text-muted">Pick a short name you will recognise later.</p>
          </div>
          <button
            className="-mr-2 -mt-1 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            type="button"
            aria-label="Close"
            onClick={cancel}
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-1.5 px-6 pb-4 pt-5">
          <label className="text-sm font-medium text-foreground" htmlFor="rename-title">
            Chat name
          </label>
          <textarea
            id="rename-title"
            ref={textareaRef}
            className={
              "box-border min-h-22 w-full resize-none rounded-lg border bg-background px-3 py-2 text-base leading-snug text-foreground transition-colors placeholder:text-muted focus:outline-hidden focus:ring-2 " +
              (atLimit ? "border-red-500 focus:border-red-500 focus:ring-red-500/30" : "border-border focus:border-primary focus:ring-primary/20")
            }
            rows={3}
            wrap="soft"
            maxLength={MAX_TITLE_LENGTH}
            value={value}
            placeholder="Untitled chat"
            aria-invalid={atLimit}
            aria-describedby="rename-title-count"
            onChange={(event) => {
              const next = event.target.value;
              if (next.length > MAX_TITLE_LENGTH && next.length > value.length) {
                return;
              }
              setValue(next);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.nativeEvent.isComposing) {
                return;
              }
              event.preventDefault();
              commit();
            }}
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-red-600 dark:text-rose-400" role="alert">
              {overLimit ? "Shorten the name to save." : atLimit ? "Maximum length reached." : ""}
            </span>
            <span id="rename-title-count" className={counterClass}>
              {value.length} / {MAX_TITLE_LENGTH}
            </span>
          </div>
          <div className="mt-1 flex justify-end">
            <button
              className="cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40"
              type="button"
              disabled={saveDisabled}
              onClick={commit}
            >
              Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
