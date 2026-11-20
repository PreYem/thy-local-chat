import { Plug } from "lucide-react";

export function ConnectionToast(props: { baseUrl: string; light: boolean }) {
  const light = props.light;

  return (
    <div className="absolute top-1 left-0 right-0 flex justify-center py-1 pointer-events-none">
      <div className={"flex items-center gap-2 mx-auto max-w-full rounded-md py-1 px-3 bg-neutral-800 border border-rose-500 text-rose-200 text-sm " + (light ? "bg-white border-rose-600 text-rose-700" : "")}>
        <Plug className="size-4" />
        <span className="text-sm">
          Hey - you need to connect your local LLM or an API endpoint (nothing answered at {props.baseUrl}).
        </span>
      </div>
    </div>
  );
}
