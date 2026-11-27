// Settings card: destructive actions (delete conversation / clear all) guarded by
// ConfirmModal-style flows reported through Sidebar callbacks.
import { Trash, CircleCheck } from "lucide-react";
import { Section } from "./SettingsPrimitives";

export function SettingsDangerCard(props: {
  clearedFlag: boolean;
  setClearedFlag: (value: boolean) => void;
  onAskClear: (onYes: () => void) => void;
  performClear: () => void;
}) {
  return (
    <Section id="danger" title="Danger zone" description="Saved chats live only in this browser." danger>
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
      {props.clearedFlag ? (
        <div className="flex items-center gap-2 text-sm text-emerald-800 dark:text-emerald-300">
          <CircleCheck className="size-4 shrink-0" />
          <span>All saved chats have been erased.</span>
        </div>
      ) : null}
    </Section>
  );
}
