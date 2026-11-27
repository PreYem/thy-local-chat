// Drag-and-drop file import target: watches dragover/drop DataTransfer events for
// file payloads, passes the dropped File to a callback, and shows drop-zone styling.
import { useEffect, useRef, useState } from "react";
import { FileCheck, Upload } from "lucide-react";

function hasFiles(dataTransfer: DataTransfer | null): boolean {
  if (dataTransfer === null) {
    return false;
  }
  return Array.from(dataTransfer.types).includes("Files");
}

function DropFile(props: { label: string; onFile: (file: File) => void; accept?: string; compact?: boolean }) {
  const accept = props.accept ?? ".json,.zip";
  const extensions = accept
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part.startsWith("."));

  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [received, setReceived] = useState<string | null>(null);
  const depth = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // If a file is dropped OUTSIDE the zone, the browser would open it and replace the app.
  useEffect(() => {
    const block = (event: DragEvent): void => {
      if (hasFiles(event.dataTransfer)) {
        event.preventDefault();
      }
    };
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => {
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
    };
  }, []);

  useEffect(() => {
    if (received === null && problem === null) {
      return;
    }
    const timer = setTimeout(() => {
      setReceived(null);
      setProblem(null);
    }, 4000);
    return () => {
      clearTimeout(timer);
    };
  }, [received, problem]);

  const take = (files: FileList | null): void => {
    if (files === null || files.length === 0) {
      return;
    }
    const file = files[0];
    const name = file.name.toLowerCase();
    if (extensions.length > 0 && !extensions.some((ext) => name.endsWith(ext))) {
      setReceived(null);
      setProblem(`"${file.name}" isn't a ${extensions.join(" or ")} file.`);
      return;
    }
    setProblem(null);
    setReceived(file.name);
    props.onFile(file);
  };

  const zoneClass =
    "flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-center transition-all duration-150 focus-visible:border-muted focus-visible:outline-hidden " +
    (props.compact ? "px-3 py-3 min-h-16" : "px-4 py-8") +
    " " +
    (dragging
      ? "scale-[1.01] border-primary bg-hover text-foreground ring-4 ring-primary/10"
      : "border-border text-muted hover:border-muted hover:bg-hover");

  return (
    <div className="flex flex-col gap-2">
      <div
        className={zoneClass}
        role="button"
        tabIndex={0}
        aria-label={props.label}
        onClick={() => {
          inputRef.current?.click();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={(event) => {
          if (!hasFiles(event.dataTransfer)) {
            return;
          }
          event.preventDefault();
          depth.current += 1;
          setDragging(true);
          setProblem(null);
        }}
        onDragOver={(event) => {
          if (!hasFiles(event.dataTransfer)) {
            return;
          }
          event.preventDefault();
          event.dataTransfer.dropEffect = "copy";
        }}
        onDragLeave={(event) => {
          if (!hasFiles(event.dataTransfer)) {
            return;
          }
          depth.current = Math.max(0, depth.current - 1);
          if (depth.current === 0) {
            setDragging(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          depth.current = 0;
          setDragging(false);
          take(event.dataTransfer.files);
        }}
      >
        <Upload className={"pointer-events-none size-6 " + (dragging ? "animate-bounce" : "")} />
        <span className="pointer-events-none text-sm font-medium">{dragging ? "Release to restore" : props.label}</span>
        <span className="pointer-events-none text-xs">{dragging ? "Drop the file anywhere in this box" : "or click to choose a file"}</span>
      </div>

      <input
        ref={inputRef}
        className="hidden"
        type="file"
        accept={accept}
        onChange={(event) => {
          take(event.target.files);
          event.target.value = "";
        }}
      />

      {received !== null ? (
        <div className="flex items-center gap-2 text-sm text-emerald-800 dark:text-emerald-300">
          <FileCheck className="size-4 shrink-0" />
          <span className="truncate">Received {received}</span>
        </div>
      ) : null}
      {problem !== null ? <p className="text-sm text-rose-700 dark:text-rose-400">{problem}</p> : null}
    </div>
  );
}

export { DropFile };
