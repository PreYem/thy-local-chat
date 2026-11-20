import { MessageSquare, SquarePlus } from "lucide-react";

function Sidebar(props: { light: boolean }) {
  const light = props.light;

  return (
    <aside className={"flex h-full w-64 shrink-0 flex-col gap-4 border-r border-neutral-800 bg-neutral-950 p-4 " + (light ? "border-neutral-300 bg-white" : "")}>
      <div className="flex items-center gap-2 px-1">
        <MessageSquare className={"size-5 " + (light ? "text-neutral-500" : "text-neutral-400")} />
        <span className={"font-semibold text-neutral-100 " + (light ? "text-neutral-800" : "")}>Thy Local Chat</span>
      </div>
      <button
        className={"flex w-full cursor-pointer items-center gap-2 rounded-lg border border-neutral-700 bg-neutral-800 px-3 py-2 text-sm text-neutral-200 transition-colors hover:bg-neutral-700 " + (light ? "border-neutral-300 bg-neutral-100 text-neutral-700 hover:bg-neutral-200" : "")}
        type={"button"}
      >
        <SquarePlus className="size-4" />
        New chat
      </button>
      <div className="flex flex-1 flex-col gap-1 overflow-y-auto" />
    </aside>
  );
}

export { Sidebar };
