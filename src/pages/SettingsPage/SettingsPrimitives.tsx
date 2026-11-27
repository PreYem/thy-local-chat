// Reusable settings form primitives (Section, Field, SliderField, inputClass) shared
// by all the Settings cards so they keep one consistent look-and-behavior.
import type { ReactNode } from "react";

export const inputBase =
  "w-full rounded-lg border border-border bg-background py-2 text-foreground placeholder:text-muted focus:border-muted focus:outline-hidden";

export const inputClass = inputBase + " px-3";

export const secondaryButton =
  "flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50";

export const primaryButton =
  "flex w-fit cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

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
        <h2 className="text-base font-semibold text-foreground">{props.title}</h2>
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
