import { useState } from "react";
import { CircleAlert, CircleCheck, PlayCircle } from "lucide-react";

const headingText =
  "Thy Local Chat runs entirely in your browser and talks to a model running on your own computer. " +
  "Start an OpenAI-compatible server (Ollama, LM Studio, llama.cpp, etc.) and type its address below, then press Test connection.";

const inputClass =
  "w-full rounded-lg border border-neutral-600 bg-neutral-700 px-3 py-2 text-neutral-100 placeholder:text-neutral-500 focus:border-neutral-400 focus:outline-none";

function OnboardingCard(props: {
  baseUrl: string;
  apiKey: string;
  light: boolean;
  status: string;
  models: string[];
  hints: string[];
  onTest: (url: string, apiKey: string) => void;
}) {
  const [typedUrl, setTypedUrl] = useState("");
  const [typedKey, setTypedKey] = useState("");
  const effectiveUrl = typedUrl === "" ? props.baseUrl : typedUrl;
  const effectiveKey = typedKey === "" ? props.apiKey : typedKey;
  const light = props.light;
  const input = inputClass + (light ? " border-neutral-300 bg-neutral-200 text-neutral-800 placeholder:text-neutral-400" : "");

  return (
    <div className={"mx-auto mt-10 flex w-full max-w-xl flex-col gap-4 rounded-xl border border-neutral-700 bg-neutral-800 p-5 " + (light ? "border-neutral-300 bg-white" : "")}>
      <p className={"text-sm leading-relaxed text-neutral-300 " + (light ? "text-neutral-500" : "")}>{headingText}</p>

      <div className="flex flex-col gap-1.5">
        <label className={"text-xs text-neutral-400 " + (light ? "text-neutral-500" : "")}>Server address</label>
        <input className={input} type="text" placeholder={props.baseUrl} onChange={(event) => setTypedUrl(event.target?.value ?? "")} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className={"text-xs text-neutral-400 " + (light ? "text-neutral-500" : "")}>API key (leave empty unless your server requires one)</label>
        <input className={input} type="password" onChange={(event) => setTypedKey(event.target?.value ?? "")} />
      </div>

      <button
        className={"flex w-fit cursor-pointer items-center gap-2 rounded-lg bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-900 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:bg-neutral-700 disabled:text-neutral-500 " + (light ? "bg-neutral-700 text-neutral-100 hover:bg-neutral-600 disabled:bg-neutral-300" : "")}
        type="button"
        disabled={props.status === "testing"}
        onClick={() => void props.onTest(effectiveUrl, effectiveKey)}
      >
        <PlayCircle className="size-4" />
        Test connection
      </button>

      {props.status === "testing" ? <div className={"text-sm text-neutral-300 " + (light ? "text-neutral-500" : "")}>Testing connection...</div> : null}

      {props.status === "ok" ? (
        <div className={"flex items-start gap-2 rounded-lg bg-emerald-950 px-3 py-2 text-emerald-300 " + (light ? "bg-emerald-50 text-emerald-800" : "")}>
          <CircleCheck className="mt-0.5 size-4 shrink-0" />
          <span className="text-sm">Connection OK. Models: {props.models.slice(0, 15).join(", ") || "(none returned)"}</span>
        </div>
      ) : null}

      {props.status === "fail" ? (
        <div className={"flex flex-col gap-2 rounded-lg bg-rose-950 px-3 py-2 text-rose-200 " + (light ? "bg-rose-100 text-rose-700" : "")}>
          <div className={"flex items-center gap-2 text-rose-300 " + (light ? "text-rose-800" : "")}>
            <CircleAlert className="size-4 shrink-0" />
            <span className="text-sm font-medium">Connection failed. Common causes:</span>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {props.hints.map((hint) => {
              return <li key={hint}>{hint}</li>;
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export { OnboardingCard };
