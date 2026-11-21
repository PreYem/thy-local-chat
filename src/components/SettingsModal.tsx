import { useState, useEffect } from "react";
import type { ReactNode } from "react";
import { loadSettings, saveSettings, clearAllConversations } from "../lib/storage";
import { testConnection } from "../lib/connection";
import { exportedModelList } from "../lib/llmClient";
import { ArrowLeft, PlayCircle, Save, CircleCheck, Trash, Check } from "lucide-react";
import { TestStatus } from "./TestStatus";

type TestInfo = {
  status: "idle" | "testing" | "ok" | "fail";
  models: string[];
  hints: string[];
};

const inputClass =
  "w-full rounded-lg border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted focus:border-muted focus:outline-hidden";

const secondaryButton =
  "flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm text-foreground transition-colors hover:bg-hover disabled:cursor-not-allowed disabled:opacity-50";

const primaryButton =
  "flex w-fit cursor-pointer items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";

function Section(props: { title: string; description?: string; danger?: boolean; children: ReactNode }) {
  const frame = props.danger ? "border-rose-200 dark:border-rose-900/60" : "border-border";
  return (
    <section className={"flex flex-col gap-4 rounded-xl border bg-surface p-5 " + frame}>
      <div className="flex flex-col gap-0.5">
        <h2 className="text-base font-semibold text-foreground">{props.title}</h2>
        {props.description ? <p className="text-sm text-muted">{props.description}</p> : null}
      </div>
      {props.children}
    </section>
  );
}

function Field(props: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-foreground">{props.label}</label>
      {props.children}
      {props.hint ? <p className="text-xs text-muted">{props.hint}</p> : null}
    </div>
  );
}

function SliderField(props: {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <label className="text-sm font-medium text-foreground">{props.label}</label>
        <span className="rounded-md bg-hover px-2 py-0.5 text-xs text-foreground">{props.value}</span>
      </div>
      <input
        className="thy-slider w-full"
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        onChange={(event) => {
          props.onChange(Number(event.target.value));
        }}
      />
      <p className="text-xs text-muted">{props.hint}</p>
    </div>
  );
}

function SettingsPage(props: { onClose: () => void; onCleared: () => void }) {
  const [saved] = useState(() => loadSettings());
  const storedModels = exportedModelList();

  const [baseUrl, setBaseUrl] = useState(saved.baseUrl);
  const [apiKey, setApiKey] = useState(saved.apiKey);
  const [model, setModel] = useState(saved.model);
  const [systemPrompt, setSystemPrompt] = useState(saved.systemPrompt);
  const [temperature, setTemperature] = useState(saved.temperature);
  const [maxTokens, setMaxTokens] = useState(saved.maxTokens);
  const [aboutUser, setAboutUser] = useState(saved.aboutUser);
  const [test, setTest] = useState<TestInfo>({ status: "idle", models: [], hints: [] });
  const [testOk, setTestOk] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [clearedFlag, setClearedFlag] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const [baseline, setBaseline] = useState({
    baseUrl: saved.baseUrl,
    apiKey: saved.apiKey,
    model: saved.model,
    systemPrompt: saved.systemPrompt,
    aboutUser: saved.aboutUser,
    temperature: saved.temperature,
    maxTokens: saved.maxTokens,
  });

  const dirty =
    baseline.baseUrl !== baseUrl ||
    baseline.apiKey !== apiKey ||
    baseline.model !== model ||
    baseline.systemPrompt !== systemPrompt ||
    baseline.aboutUser !== aboutUser ||
    baseline.temperature !== temperature ||
    baseline.maxTokens !== maxTokens;

  useEffect(() => {
    if (!savedFlag) {
      return;
    }
    const timer = setTimeout(() => {
      setSavedFlag(false);
    }, 2500);
    return () => {
      clearTimeout(timer);
    };
  }, [savedFlag]);

  const models = test.models.length > 0 ? test.models : storedModels;
  const pickedModel = model === "" && models.length > 0 ? models[0] : model;

  const save = (): void => {
    const current = loadSettings();
    const next = {
      ...current,
      baseUrl: baseUrl,
      apiKey: apiKey,
      systemPrompt: systemPrompt,
      aboutUser: aboutUser,
      model: model,
      temperature: temperature,
      maxTokens: maxTokens,
    };
    if (test.status !== "idle") {
      next.connectionTested = testOk;
    }
    void saveSettings(next);
    setBaseline({ baseUrl, apiKey, model, systemPrompt, aboutUser, temperature, maxTokens });
    setSavedFlag(true);
  };

  const discard = (): void => {
    setBaseUrl(baseline.baseUrl);
    setApiKey(baseline.apiKey);
    setModel(baseline.model);
    setSystemPrompt(baseline.systemPrompt);
    setAboutUser(baseline.aboutUser);
    setTemperature(baseline.temperature);
    setMaxTokens(baseline.maxTokens);
  };

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-background">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 pb-28 pt-8">
          <div className="flex flex-col gap-3">
            <button className={secondaryButton} type="button" onClick={props.onClose}>
              <ArrowLeft className="size-4" />
              Back to chat
            </button>
            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-semibold text-foreground">Settings</h1>
              <p className="text-sm text-muted">Everything stays in your browser. Changes are only stored when you press Save.</p>
            </div>
          </div>

          <Section title="Connection" description="The address of your local LLM server (OpenAI-compatible).">
            <Field label="Server address">
              <input
                className={inputClass}
                type="text"
                value={baseUrl}
                placeholder="http://localhost:8080/v1"
                onChange={(event) => {
                  setBaseUrl(event.target.value);
                }}
              />
            </Field>
            <Field label="API key" hint="Optional. Stored only in this browser and sent only to the address above. Don't paste real cloud keys here.">
              <input
                className={inputClass}
                type="password"
                autoComplete="off"
                value={apiKey}
                onChange={(event) => {
                  setApiKey(event.target.value);
                }}
              />
            </Field>
            <button
              className={secondaryButton}
              type="button"
              disabled={test.status === "testing"}
              onClick={() => {
                setTest({ status: "testing", models: [], hints: [] });
                void testConnection(baseUrl, apiKey, false, (ok, fetched, hints, _tested) => {
                  setTestOk(ok);
                  setTest(ok ? { status: "ok", models: fetched, hints: [] } : { status: "fail", models: [], hints: hints });
                });
              }}
            >
              <PlayCircle className="size-4" />
              {test.status === "testing" ? "Testing..." : "Test connection"}
            </button>
            <TestStatus test={test} />
          </Section>

          <Section title="Model" description={pickedModel === "" ? "No model yet. Test the connection to load the list." : "Using: " + pickedModel}>
            {models.length === 0 ? (
              <p className="text-sm text-muted">The model list appears here after a successful connection test.</p>
            ) : (
              <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Model">
                {models.map((name) => {
                  const chosen = name === pickedModel;
                  const rowClass =
                    "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-hover " +
                    (chosen ? "border-muted bg-hover text-foreground" : "border-border text-muted");
                  return (
                    <button
                      key={name}
                      className={rowClass}
                      type="button"
                      role="radio"
                      aria-checked={chosen}
                      onClick={() => {
                        setModel(name);
                      }}
                    >
                      <span className="truncate">{name}</span>
                      {chosen ? <Check className="size-4 shrink-0" /> : null}
                    </button>
                  );
                })}
              </div>
            )}
          </Section>

          <Section title="Behavior" description="Instructions the model gets with every conversation.">
            <Field label="System prompt" hint="How the model should behave.">
              <textarea
                className={inputClass + " h-28 resize-y"}
                value={systemPrompt}
                onChange={(event) => {
                  setSystemPrompt(event.target.value);
                }}
              />
            </Field>
            <Field label="About you" hint="Who you are, what to call you, background the model should remember.">
              <textarea
                className={inputClass + " h-28 resize-y"}
                value={aboutUser}
                onChange={(event) => {
                  setAboutUser(event.target.value);
                }}
              />
            </Field>
          </Section>

          <Section title="Generation" description="Fine-tune how the model writes its replies.">
            <SliderField
              label="Temperature"
              hint="Lower is more focused and predictable, higher is more creative."
              value={temperature}
              min={0}
              max={2}
              step={0.05}
              onChange={setTemperature}
            />
            <SliderField
              label="Max tokens"
              hint="The longest reply the model may write."
              value={maxTokens}
              min={256}
              max={16384}
              step={256}
              onChange={setMaxTokens}
            />
          </Section>

          <Section title="Danger zone" description="Saved chats live only in this browser." danger>
            {confirmClear ? (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-foreground">Delete every saved chat? This can't be undone.</p>
                <div className="flex items-center gap-2">
                  <button
                    className="flex w-fit cursor-pointer items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
                    type="button"
                    onClick={() => {
                      void clearAllConversations().then(
                        (ok) => {
                          if (ok) {
                            setClearedFlag(true);
                            props.onCleared();
                          }
                          setConfirmClear(false);
                        },
                        () => {
                          setConfirmClear(false);
                        },
                      );
                    }}
                  >
                    <Trash className="size-4" />
                    Yes, delete everything
                  </button>
                  <button
                    className={secondaryButton}
                    type="button"
                    onClick={() => {
                      setConfirmClear(false);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-rose-300 px-3 py-2 text-sm text-rose-700 transition-colors hover:bg-hover dark:border-rose-900 dark:text-rose-400"
                type="button"
                onClick={() => {
                  setClearedFlag(false);
                  setConfirmClear(true);
                }}
              >
                <Trash className="size-4" />
                Delete all saved chats
              </button>
            )}
            {clearedFlag ? (
              <div className="flex items-center gap-2 text-sm text-emerald-800 dark:text-emerald-300">
                <CircleCheck className="size-4 shrink-0" />
                <span>All saved chats have been erased.</span>
              </div>
            ) : null}
          </Section>
        </div>
      </div>

      {dirty ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center px-4">
          <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-border bg-surface py-2 pl-4 pr-2 shadow-lg">
            <span className="flex items-center gap-2 text-sm text-foreground">
              <span className="size-2 rounded-full bg-amber-500" />
              Unsaved changes
            </span>
            <button
              className="cursor-pointer rounded-lg px-3 py-1.5 text-sm text-muted transition-colors hover:bg-hover hover:text-foreground"
              type="button"
              onClick={discard}
            >
              Discard
            </button>
            <button className={primaryButton} type="button" onClick={save}>
              <Save className="size-4" />
              Save
            </button>
          </div>
        </div>
      ) : savedFlag ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center px-4">
          <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-2 text-sm text-emerald-800 shadow-lg dark:text-emerald-300">
            <CircleCheck className="size-4 shrink-0" />
            Saved
          </div>
        </div>
      ) : null}
    </div>
  );
}

export { SettingsPage };
