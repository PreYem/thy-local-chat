// Settings card: destructive actions (delete all chats / complete reset) guarded by
// ConfirmModal-style flows reported through Sidebar callbacks.
import { Trash, RotateCcw, CircleCheck } from "lucide-react";
import { Section } from "./SettingsPrimitives";

export function SettingsDangerCard(props: {
  clearedFlag: boolean;
  setClearedFlag: (value: boolean) => void;
  onAskClear: (onYes: () => void) => void;
  performClear: () => void;
  onAskReset: (onYes: () => void) => void;
  performReset: () => void;
}) {
  return (
    <Section id="danger" title="Danger zone" description="Saved chats live only in this browser." danger>
      <div className="flex flex-wrap items-center gap-2">
        <button
          className="flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-rose-300 px-3 py-2 text-sm text-rose-700 transition-colors hover:bg-hover dark:border-rose-900 dark:text-rose-400"
          type="button"
          onClick={() => {
            props.setClearedFlag(false);
            props.onAskClear(props.performClear);
          }}
        >
          <Trash className="size-4" />
          Delete all saved chats
        </button>
        <button
          className="flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-rose-300 px-3 py-2 text-sm text-rose-700 transition-colors hover:bg-hover dark:border-rose-900 dark:text-rose-400"
          type="button"
          title="Erases all chats and all saved settings, then refreshes the page"
          onClick={() => {
            props.onAskReset(props.performReset);
          }}
        >
          <RotateCcw className="size-4" />
          Complete reset (chats + settings)
        </button>
      </div>
      {props.clearedFlag ? (
        <div className="flex items-center gap-2 text-sm text-emerald-800 dark:text-emerald-300">
          <CircleCheck className="size-4 shrink-0" />
          <span>All saved chats have been erased.</span>
        </div>
      ) : null}
    </Section>
  );
}
