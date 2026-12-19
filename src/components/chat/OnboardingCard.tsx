// First-run onboarding card: LLM endpoint URL + API key form with save/test
// actions; validates input client-side and reports via callbacks to App.
import { useState } from "react";
import { CircleAlert, CircleCheck, PlayCircle, Save } from "lucide-react";
import { normalizeBaseUrl } from "../../lib/llmClient";
import { SecretInput } from "../../pages/SettingsPage/SettingsPrimitives";

const headingText =
  "Thy Local Chat runs entirely in your browser and talks to a model running on your own computer. " +
  "Start an OpenAI-compatible server (Ollama, LM Studio, llama.cpp, etc.), type its address below, press Test to preview its models, then Save to store it and begin.";

const ONBOARD_FADE_MS = 300;

const inputClass =
  "w-full rounded-lg border border-border bg-surface px-3 py-2 text-foreground placeholder:text-muted focus:border-muted focus:outline-hidden";

function OnboardingCard(props: {
  baseUrl: string;
  apiKey: string;
  status: string;
  models: string[];
  hints: string[];
  probeFailed?: boolean;
  onTest: (url: string, apiKey: string) => void;
  onSave: (url: string, apiKey: string) => void;
  fadingAt?: number;
}) {
  const [typedUrl, setTypedUrl] = useState("");
  const [typedKey, setTypedKey] = useState("");

  const fadeElapsed = props.fadingAt === undefined ? ONBOARD_FADE_MS + 1 : Date.now() - props.fadingAt;
  const fading = fadeElapsed < ONBOARD_FADE_MS;
  const effectiveUrl = typedUrl === "" ? props.baseUrl : typedUrl;
  const effectiveKey = typedKey === "" ? props.apiKey : typedKey;

  return (
    <div
      data-onboarding="1"
      className={
        "mx-auto mt-10 flex w-full max-w-xl flex-col gap-4 rounded-xl border border-border bg-surface p-5 " +
        (fading ? "thy-banner-fade" : "")
      }
      style={fading ? { animationDelay: `-${Math.min(fadeElapsed, ONBOARD_FADE_MS)}ms` } : undefined}
    >
      <p className="text-sm leading-relaxed text-muted">{headingText}</p>

      {props.probeFailed === true ? (
        <div className="flex items-start gap-2 rounded-lg bg-amber-100 px-3 py-2 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          <CircleAlert className="mt-0.5 size-4 shrink-0" />
          <span className="text-sm">The saved server could not be reached at launch. Check that it is running, then test below.</span>
        </div>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <label className="text-xs text-muted">Server address</label>
        <input
          className={inputClass}
          type="text"
          placeholder="localhost:8080"
          onChange={(event) => setTypedUrl(event.target?.value ?? "")}
          onBlur={() => {
            if (typedUrl !== "") {
              setTypedUrl(normalizeBaseUrl(typedUrl));
            }
          }}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs text-muted">API key (leave empty unless your server requires one)</label>
        <SecretInput value={typedKey} onChange={setTypedKey} ariaLabel="API key" />
      </div>

      <div className="flex flex-wrap items-center gap-2 w-full">
        <button
          className="flex w-fit cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:bg-hover disabled:text-muted"
          type="button"
          disabled={props.status === "testing"}
          onClick={() => void props.onTest(effectiveUrl, effectiveKey)}
        >
          <PlayCircle className="size-4" />
          Test connection
        </button>
        <button
          className="flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50"
          type="button"
          disabled={props.status === "testing"}
          onClick={() => void props.onSave(effectiveUrl, effectiveKey)}
        >
          <Save className="size-4" />
          Save connection
        </button>
      </div>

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
