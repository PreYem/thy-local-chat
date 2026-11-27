// Toast notification stack: timing constants (TOAST_*), slide-in/out CSS resume
// via negative animationDelay, and the render of App's `toasts` state (max 3).
// Keep the internal "toast" naming - it is load-bearing (see inner comment).
import type { ReactNode } from "react";

// Notification timing lives HERE - change these to tune the notification system.
// NOTE: the internal hooks keep the "toast" name on purpose (TOAST_* constants,
// .thy-toast-in/.thy-toast-out CSS classes + keyframes in index.css, and App's
// `toasts` state + notify/dismissToast wiring). Do NOT rename those - they are
// load-bearing for the negative-animationDelay resume logic.
export const TOAST_MS = 2000;
export const TOAST_SLIDE_MS = 300;
export const TOAST_MAX = 3;

export type NotificationItem = {
  id: number;
  text: string;
  icon: ReactNode;
  tone: string;
  out: boolean;
  birth: number;
  outAt: number;
};

const toastBase = "flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-1.5 text-sm shadow-xl cursor-pointer";

function toneClass(tone: string): string {
  if (tone === "ok") {
    return "text-emerald-800 dark:text-emerald-300";
  }
  if (tone === "bad") {
    return "text-rose-700 dark:text-rose-400";
  }
  return "text-foreground";
}

export function Notification(props: { toasts: NotificationItem[]; onDismiss: (id: number) => void }) {
  if (props.toasts.length === 0) {
    return null;
  }
  return (
    <div role="status" aria-live="polite" aria-atomic="false" className="fixed top-2 left-1/2 -translate-x-1/2 z-60 flex flex-col gap-2">
      {props.toasts.map((item) => {
        return (
          <div
            key={item.id}
            className={toastBase + " " + toneClass(item.tone) + " " + (item.out ? "thy-toast-out" : "thy-toast-in")}
            style={{
              animationDuration: `${TOAST_SLIDE_MS}ms`,
              animationDelay: `-${Math.min(item.out ? (item.outAt === 0 ? 0 : Date.now() - item.outAt) : Date.now() - item.birth, TOAST_SLIDE_MS)}ms`,
            }}
            onClick={() => {
              props.onDismiss(item.id);
            }}
          >
            {item.icon}
            <span className="flex-1">{item.text}</span>
          </div>
        );
      })}
    </div>
  );
}
