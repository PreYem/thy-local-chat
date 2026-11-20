import { Plug } from "lucide-react";

export function ConnectionToast(props: { baseUrl: string }) {
  return (
    <div className="absolute top-1 left-0 right-0 flex justify-center py-1 pointer-events-none">
      <div className="flex items-center gap-2 mx-auto max-w-full rounded-md py-1 px-3 bg-rose-100 border border-rose-500 dark:border-rose-400 text-rose-800 dark:bg-rose-950 dark:text-rose-300 text-sm">
        <Plug className="size-4" />
        <span className="text-sm">
          Hey - you need to connect your local LLM or an API endpoint (nothing answered at {props.baseUrl}).
        </span>
      </div>
    </div>
  );
}
