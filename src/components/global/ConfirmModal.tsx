// Generic confirm modal with tone (ok/bad/warn), icon and confirm/cancel actions;
// open/close animation stamps (MODAL_ANIM_MS) shared with RenameChatModal.
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Trash, TriangleAlert, Check } from "lucide-react";

export const MODAL_ANIM_MS = 180;

const panelBase =
  "flex w-fit flex-col gap-4 rounded-xl border border-border bg-surface px-7 py-6 text-base shadow-2xl";

function toneIconClass(tone: string): string {
  if (tone === "warn") {
    return "text-amber-600 dark:text-amber-300";
  }
  if (tone === "ok") {
    return "text-emerald-700 dark:text-emerald-300";
  }
  return "text-rose-600 dark:text-rose-400";
}

function toneButtonClass(tone: string): string {
  if (tone === "warn") {
    return "bg-amber-500";
  }
  if (tone === "ok") {
    return "bg-emerald-600";
  }
  return "bg-rose-600";
}

function toneIcon(tone: string): ReactNode {
  if (tone === "warn") {
    return <TriangleAlert className="size-5 shrink-0" />;
  }
  if (tone === "ok") {
    return <Check className="size-5 shrink-0" />;
  }
  return <Trash className="size-5 shrink-0" />;
}

export function ConfirmModal(props: {
  message: string;
  tone: string;
  confirmLabel: string;
  openAt: number;
  closingAt: number;
  onYes: () => void;
  onNo: () => void;
}) {
  const done = useRef(false);
  const yesButtonRef = useRef<HTMLButtonElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (yesButtonRef.current !== null) {
      yesButtonRef.current.focus();
    }
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        props.onNo();
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("keydown", handler);
    };
  }, []);

  const decideYes = (): void => {
    if (props.closingAt !== 0 || done.current) {
      return;
    }
    done.current = true;
    props.onYes();
  };

  const decideNo = (): void => {
    if (props.closingAt !== 0 || done.current) {
      return;
    }
    done.current = true;
    props.onNo();
  };

  const closing = props.closingAt !== 0;
  const elapsed = Math.min(Date.now() - (closing ? props.closingAt : props.openAt), MODAL_ANIM_MS);
  const animStyle = { animationDuration: `${MODAL_ANIM_MS}ms`, animationDelay: `-${elapsed}ms` };

  return (
    <div
      ref={backdropRef}
      className={"fixed inset-0 z-55 cursor-pointer flex items-center justify-center bg-background/70 " + (closing ? "thy-banner-fade" : "thy-modal-backdrop")}
      style={animStyle}
      onClick={(event) => {
        if (event.target === backdropRef.current) {
          decideNo();
        }
      }}
    >
      <div
        className={panelBase + " " + (closing ? "thy-modal-close" : "thy-modal-open")}
        style={animStyle}
        role="dialog"
        aria-label={props.message}
      >
        <div className="flex items-center gap-2">
          <span className={toneIconClass(props.tone)}>{toneIcon(props.tone)}</span>
          <span className="flex-1 text-base font-medium text-foreground">{props.message}</span>
        </div>
        <p className="text-sm text-muted">This action is irreversible.</p>
        <div className="flex items-center gap-3">
          <button
            ref={yesButtonRef}
            className={"flex w-fit cursor-pointer items-center gap-2 rounded-lg px-5 py-2.5 text-base font-medium text-white transition-opacity hover:opacity-90 " + toneButtonClass(props.tone)}
            type="button"
            onClick={decideYes}
          >
            <Check className="size-4" />
            {props.confirmLabel}
          </button>
          <button
            className="flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-5 py-2.5 text-base text-foreground transition-colors hover:bg-hover"
            type="button"
            onClick={decideNo}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
