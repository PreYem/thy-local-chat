// Red card listing likely causes of a chat failure (hints array + raw message).
// Pure render of hints produced by lib/errorHints.ts and App.tsx error paths.
import { CircleAlert } from "lucide-react";

export function ErrorCard(props: { hints: string[]; message: string }) {
  return (
    <div className="flex w-full flex-col gap-2 rounded-lg bg-rose-100 px-4 py-3 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
      <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
        <CircleAlert className="size-4 shrink-0" />
        <span className="text-sm font-medium">Chat trouble - likely causes:</span>
      </div>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {props.hints.map((hint) => {
          return <li key={hint}>{hint}</li>;
        })}
      </ul>
      {props.message !== "" ? (
        <pre className="bg-transparent whitespace-pre-wrap wrap-break-word text-xs text-rose-800 dark:text-rose-300">{props.message}</pre>
      ) : null}
    </div>
  );
}
