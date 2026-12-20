// Reusable settings form primitives (Section, Field, SliderField, inputClass,
// SecretInput) shared by all the Settings cards so they keep one
// consistent look-and-behavior.
import { useId, useState } from "react";
import type { ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";

export const inputBase =
  "w-full rounded-lg border border-border bg-background py-2 text-foreground placeholder:text-muted focus:border-muted focus:outline-hidden";

export const inputClass = inputBase + " px-3";

export const secondaryButton =
  "flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50";

export const primaryButton =
  "flex w-fit cursor-pointer items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

export const ghostButton = "cursor-pointer rounded-lg px-3 py-1.5 text-sm text-muted transition-colors hover:bg-hover hover:text-foreground";

export const barShell = "pointer-events-none absolute inset-x-0 bottom-5 flex justify-center px-4";
export const barCard = "pointer-events-auto flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface py-2 pl-4 pr-2 shadow-lg";

export type TestInfo = {
  status: "idle" | "testing" | "ok" | "fail";
  models: string[];
  hints: string[];
};

export function Section(props: { id: string; title: string; description?: string; danger?: boolean; children: ReactNode }) {
  const frame = props.danger ? "border-rose-200 dark:border-rose-900/60" : "border-border";
  return (
    <section id={"settings-" + props.id} className={"flex scroll-mt-32 flex-col gap-4 rounded-xl border bg-surface p-4 md:p-5 " + frame}>
      <div className="flex flex-col gap-0.5">
        <h2 className="text-base font-semibold tracking-tight text-foreground">{props.title}</h2>
        {props.description ? <p className="text-sm text-muted">{props.description}</p> : null}
      </div>
      {props.children}
    </section>
  );
}

export function Field(props: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-foreground">{props.label}</label>
      {props.children}
      {props.hint ? <p className="text-xs text-muted">{props.hint}</p> : null}
    </div>
  );
}

// SecretInput: a secret field (API key / token) that masks its characters with
// bullets itself instead of using type="password". Browsers that decorate native
// password fields — Firefox/LibreWolf's reveal button, Edge's ::-ms-reveal —
// have nothing to decorate here, so exactly ONE custom toggle shows in every
// browser. While masked, edits are mapped back onto the real value: pure
// deletions use the caret position (exact for backspace, the Delete key, and
// selection-deletes); typing, pasting, and replacements use a prefix/suffix diff.
const MASK = "•";

function applyMaskedEdit(real: string, newMasked: string, caret: number): string {
  const oldMasked = MASK.repeat(real.length);
  const oldLen = real.length;
  const newLen = newMasked.length;
  const max = Math.min(oldLen, newLen);
  let prefix = 0;
  while (prefix < max && oldMasked[prefix] === newMasked[prefix]) prefix++;
  let suffix = 0;
  while (suffix < max - prefix && oldMasked[oldLen - 1 - suffix] === newMasked[newLen - 1 - suffix]) suffix++;
  const removed = oldLen - prefix - suffix;
  const inserted = newMasked.slice(prefix, newLen - suffix);

  if (removed === 0) {
    // Pure insertion (typing / pasting into the masked field): the diff is exact.
    return real.slice(0, prefix) + inserted + real.slice(prefix);
  }
  const insertedIsMask = inserted === "" || inserted.split("").every((ch) => ch === MASK);
  if (insertedIsMask) {
    // Pure deletion: the caret marks the START of the deleted range, which is
    // exact for backspace, the Delete key, and selection-deletes alike.
    if (caret >= 0 && caret + removed <= oldLen) {
      return real.slice(0, caret) + real.slice(caret + removed);
    }
    return real.slice(0, prefix) + real.slice(prefix + removed); // defensive fallback
  }
  // Replacement (selection + typed/pasted real characters): the diff is exact.
  return real.slice(0, prefix) + inserted + real.slice(prefix + removed);
}

export function SecretInput(props: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  ariaLabel: string;
  id?: string;
}) {
  // Owns its own visibility state, so callers never thread showKey through.
  const [revealed, setRevealed] = useState(false);
  const generatedId = useId();
  const inputId = props.id ?? generatedId;

  return (
    <div className="relative">
      <input
        id={inputId}
        className={inputBase + " pl-3 pr-10"}
        type="text"
        autoComplete={props.autoComplete ?? "off"}
        value={revealed ? props.value : MASK.repeat(props.value.length)}
        placeholder={props.placeholder}
        aria-label={props.ariaLabel}
        spellCheck={false}
        data-1p-ignore
        data-lpignore="true"
        onChange={(event) => {
          if (revealed) {
            props.onChange(event.target.value);
            return;
          }
          props.onChange(applyMaskedEdit(props.value, event.target.value, event.target.selectionStart ?? -1));
        }}
      />
      <button
        className="absolute right-1.5 top-1/2 flex -translate-y-1/2 cursor-pointer items-center rounded-md p-1.5 text-muted transition-colors hover:bg-hover hover:text-foreground"
        type="button"
        aria-label={revealed ? "Hide secret" : "Show secret"}
        aria-pressed={revealed}
        aria-controls={inputId}
        onClick={() => {
          setRevealed((shown) => !shown);
        }}
      >
        {revealed ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

export function SliderField(props: { label: string; hint: string; value: number; min: number; max: number; step: number; onChange: (value: number) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-foreground">{props.label}</label>
        <span className="rounded-md bg-hover px-2 py-0.5 text-xs text-foreground">{props.value.toLocaleString()}</span>
      </div>
      <input
        className="thy-slider w-full"
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(event) => {
          props.onChange(Number(event.target.value));
        }}
      />
      <div className="flex justify-between text-xs text-muted">
        <span>{props.min.toLocaleString()}</span>
        <span>{props.max.toLocaleString()}</span>
      </div>
      <p className="text-xs text-muted">{props.hint}</p>
    </div>
  );
}
