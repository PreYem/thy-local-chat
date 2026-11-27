// Settings header bar (title + save indicator row rendered per settings screen).
import { Save, CircleCheck } from "lucide-react";
import { barShell, barCard, ghostButton, primaryButton } from "./SettingsPrimitives";

export function SettingsBar(props: {
  confirmLeave: boolean;
  dirty: boolean;
  savedFlag: boolean;
  onClose: () => void;
  save: () => void;
  discard: () => void;
  setConfirmLeave: (value: boolean) => void;
}) {
  if (props.confirmLeave) {
    return (
      <div className={barShell}>
        <div className={barCard}>
          <span className="text-sm text-foreground">Leave without saving?</span>
          <button className={ghostButton} type="button" onClick={() => { props.setConfirmLeave(false); }}>
            Keep editing
          </button>
          <button className={ghostButton} type="button" onClick={props.onClose}>
            Discard &amp; leave
          </button>
          <button className={primaryButton} type="button" onClick={() => { props.save(); props.onClose(); }}>
            <Save className="size-4" />
            Save &amp; leave
          </button>
        </div>
      </div>
    );
  }
  if (props.dirty) {
    return (
      <div className={barShell}>
        <div className={barCard}>
          <span className="flex items-center gap-2 text-sm text-foreground">
            <span className="size-2 rounded-full bg-amber-500" />
            Unsaved changes
          </span>
          <button className={ghostButton} type="button" onClick={props.discard}>
            Discard
          </button>
          <button className={primaryButton} type="button" onClick={props.save}>
            <Save className="size-4" />
            Save
          </button>
        </div>
      </div>
    );
  }
  if (props.savedFlag) {
    return (
      <div className={barShell}>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm text-emerald-800 shadow-lg dark:text-emerald-300">
          <CircleCheck className="size-4 shrink-0" />
          Saved
        </div>
      </div>
    );
  }
  return null;
}
