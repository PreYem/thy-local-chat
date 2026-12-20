// Small section heading inside the sidebar list (icon + label + optional count pill).
import type { ReactNode } from "react";

export function SectionLabel(props: { icon: ReactNode; label: string; count?: number }) {
  return (
    <div className="flex items-center gap-1.5 px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
      {props.icon}
      <span>{props.label}</span>
      {props.count !== undefined ? <span className="ml-auto rounded-full bg-hover px-1.5 py-px text-[10px]">{props.count}</span> : null}
    </div>
  );
}
