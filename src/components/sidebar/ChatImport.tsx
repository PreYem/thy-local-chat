// Sidebar drop-file zone for .json conversation imports: listens for drops on its
// root node and calls importConversationFile, reporting the result via onResult.
import { useState, useEffect, useRef } from "react";
import { importConversationFile } from "../../lib/importConversation";
import { FileDown } from "lucide-react";

function ChatImport(props: { onImported: () => void; onResult: (message: string) => void }) {
  const [zone, setZone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const hit = (event: DragEvent): boolean => {
      const node = rootRef.current;
      if (node === null) {
        return false;
      }
      const rect = node.getBoundingClientRect();
      return event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    };
    const onDragOver = (event: DragEvent) => {
      if (event.dataTransfer != null && event.dataTransfer.files.length > 0 && hit(event)) {
        setZone(true);
      }
    };
    const onDrop = (event: DragEvent) => {
      setZone(false);
      if (!hit(event)) {
        return;
      }
      const transfer = event.dataTransfer;
      if (transfer == null || transfer.files.length === 0) {
        return;
      }
      const file = transfer.files[0];
      void importConversationFile(file).then(
        (message) => {
          props.onResult(message);
          if (message === "") {
            props.onImported();
          }
        },
        () => {
          props.onResult("Import failed - the file could not be read.");
        },
      );
    };
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={
        "w-full h-10 rounded-lg border border-dashed border-muted mt-2 transition-colors " +
        (zone ? "bg-hover" : "opacity-0")
      }
    >
      {zone ? (
        <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-muted">
          <FileDown className="size-3.5" />
          Drop a conversation .json here
        </div>
      ) : null}
    </div>
  );
}

export { ChatImport };
