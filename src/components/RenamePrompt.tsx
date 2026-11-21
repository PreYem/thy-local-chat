import { useEffect, useRef, useState } from "react";
import { Pencil } from "lucide-react";

const MAX_TITLE_LENGTH = 80;

function RenamePrompt(props: {
  left: number;
  top: number;
  width: number;
  currentTitle: string;
  onCommit: (title: string) => void;
  onCancel: () => void;
}) {
  const [value, setValue] = useState(props.currentTitle);
  const inputRef = useRef<HTMLInputElement>(null);
  const finished = useRef(false);

  useEffect(() => {
    const node = inputRef.current;
    if (node === null) {
      return;
    }
    node.focus();
    node.select();
  }, []);

  const commit = (): void => {
    if (finished.current) {
      return;
    }
    finished.current = true;
    const title = value.trim();
    if (title !== "" && title !== props.currentTitle) {
      props.onCommit(title);
    } else {
      props.onCancel();
    }
  };

  const cancel = (): void => {
    if (finished.current) {
      return;
    }
    finished.current = true;
    props.onCancel();
  };

  return (
    <div
      className="fixed z-50 flex flex-col gap-1 rounded-lg border border-border bg-surface px-2 py-2 shadow-xl"
      style={{ left: props.left, top: props.top, width: props.width }}
      role="dialog"
      aria-label="Rename conversation"
    >
      <div className="flex items-center gap-2">
        <Pencil className="size-4 shrink-0 text-muted" />
        <input
          ref={inputRef}
          className="min-w-0 flex-1 rounded-md border border-muted bg-hover px-2 py-1 text-sm text-foreground focus:outline-hidden"
          type="text"
          value={value}
          maxLength={MAX_TITLE_LENGTH}
          onChange={(event) => {
            setValue(event.target.value);
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              cancel();
              return;
            }
            if (event.key !== "Enter" || event.nativeEvent.isComposing) {
              return;
            }
            event.preventDefault();
            commit();
          }}
        />
      </div>
      <span className="pl-6 text-xs text-muted">Enter to save · Esc to cancel</span>
    </div>
  );
}

export { RenamePrompt };