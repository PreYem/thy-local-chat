import { ArrowUp } from "lucide-react";
import { exportedModelList } from "../lib/llmClient";
import { loadSettings } from "../lib/storage";
import type { Settings } from "../lib/storage";

function InputBar(props: { light: boolean }) {
  const saved: Settings = loadSettings();
  const models = exportedModelList();
  const activeModel = saved.model !== "" ? saved.model : (models.length > 0 ? models[0] : "");
  const light = props.light;

  return (
    <div className="shrink-0 px-4 pb-4 pt-2">
      <div className={"flex items-center gap-2 mx-auto w-full max-w-3xl justify-between text-xs text-neutral-400 " + (light ? "text-neutral-500" : "")}>
        <span>
          Model: {activeModel === "" ? "none yet" : activeModel}
        </span>
      </div>
      <div className={"mx-auto flex w-full max-w-3xl items-end gap-2 rounded-2xl border border-neutral-700 bg-neutral-800 p-2 focus-within:border-neutral-500 " + (light ? "border-neutral-300 bg-white focus-within:border-neutral-400" : "")}>
        <textarea
          className={"max-h-48 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-neutral-100 placeholder:text-neutral-500 focus:outline-none " + (light ? "text-neutral-800 placeholder:text-neutral-400" : "")}
          rows={1}
          placeholder="Speak thy mind..."
        />
        <button
          className={"flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-neutral-100 text-neutral-900 transition-colors hover:bg-white " + (light ? "bg-neutral-700 text-neutral-100 hover:bg-neutral-600" : "")}
          type="button"
          aria-label="Send"
        >
          <ArrowUp className="size-5" />
        </button>
      </div>
    </div>
  );
}

export { InputBar };