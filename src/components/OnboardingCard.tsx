import { useState } from "react";
import { CircleAlert, CircleCheck, PlayCircle } from "lucide-react";

const headingText =
  "Thy Local Chat runs entirely in your browser and talks to a model running on your own computer. " +
  "Start an OpenAI-compatible server (Ollama, LM Studio, llama.cpp, etc.) and type its address below, then press Test connection.";

const inputClass =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground placeholder:text-muted focus:border-muted focus:outline-hidden";

function OnboardingCard(props: {
  baseUrl: string;
  apiKey: string;
  status: string;
  models: string[];
  hints: string[];
  onTest: (url: string, apiKey: string) => void;
}) {
  const [typedUrl, setTypedUrl] = useState("");
  const [typedKey, setTypedKey] = useState("");
  const effectiveUrl = typedUrl === "" ? props.baseUrl : typedUrl;
  const effectiveKey = typedKey === "" ? props.apiKey : typedKey;

  return (
    <div data-onboarding="1" className="mx-auto mt-10 flex w-full max-w-xl flex-col gap-4 rounded-xl border border-border bg-surface p-5">
      <p className="text-sm leading-relaxed text-muted">{headingText}</p>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs text-muted">Server address</label>
        <input className={inputClass} type="text" placeholder={props.baseUrl} onChange={(event) => setTypedUrl(event.target?.value ?? "")} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs text-muted">API key (leave empty unless your server requires one)</label>
        <input className={inputClass} type="password" onChange={(event) => setTypedKey(event.target?.value ?? "")} />
      </div>

      <button
        className="flex w-fit cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:bg-hover disabled:text-muted"
        type="button"
        disabled={props.status === "testing"}
        onClick={() => void props.onTest(effectiveUrl, effectiveKey)}
      >
        <PlayCircle className="size-4" />
        Test connection
      </button>

      {props.status === "testing" ? <div className="text-sm text-muted">Testing connection...</div> : null}

      {props.status === "ok" ? (
        <div className="flex items-start gap-2 rounded-lg bg-emerald-100 px-3 py-2 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
          <CircleCheck className="mt-0.5 size-4 shrink-0" />
          <span className="text-sm">Connection OK. Models: {props.models.slice(0, 15).join(", ") || "(none returned)"}</span>
        </div>
      ) : null}

      {props.status === "fail" ? (
        <div className="flex flex-col gap-2 rounded-lg bg-rose-100 px-3 py-2 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
          <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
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
