// Settings screen: composes the settings cards, handles save/clear flow, close
// callback and the danger-zone confirmations; heavy state lives in storage.ts.
import { useState, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { loadSettings, saveSettings, clearAllConversations, resetSettings } from "../../lib/storage";
import { restoreBackupFile } from "../../lib/backup";
import { exportedModelList, exportedModelLimits } from "../../lib/llmClient";
import { ArrowLeft, Save, FileUp } from "lucide-react";
import { SettingsConnectionCard } from "./SettingsConnectionCard";
import { SettingsModelCard } from "./SettingsModelCard";
import { SettingsBehaviorCard } from "./SettingsBehaviorCard";
import { SettingsGenerationCard } from "./SettingsGenerationCard";
import { SettingsSearchCard } from "./SettingsSearchCard";
import { SettingsVoiceCard } from "./SettingsVoiceCard";
import { SettingsBackupCard } from "./SettingsBackupCard";
import { SettingsDangerCard } from "./SettingsDangerCard";
import { SettingsBar } from "./SettingsBar";
import { secondaryButton } from "./SettingsPrimitives";
import type { TestInfo } from "./SettingsPrimitives";

const NAV: { id: string; label: string }[] = [
  { id: "connection", label: "Connection" },
  { id: "model", label: "Model" },
  { id: "behavior", label: "Behavior" },
  { id: "generation", label: "Generation" },
  { id: "search", label: "Web search" },
  { id: "voice", label: "Voice input" },
  { id: "backup", label: "Backup" },
  { id: "danger", label: "Danger zone" },
];

function SettingsPage(props: {
  onClose: () => void;
  onCleared: () => void;
  onChatsChanged: () => void;
  notify: (text: string, icon: ReactNode, tone: string) => void;
  onAskClear: (onYes: () => void) => void;
  onAskReset: (onYes: () => void) => void;
}) {
  const [saved] = useState(() => loadSettings());
  const storedModels = exportedModelList();

  const [baseUrl, setBaseUrl] = useState(saved.baseUrl);
  const [apiKey, setApiKey] = useState(saved.apiKey);
  const [model, setModel] = useState(saved.model);
  const [systemPrompt, setSystemPrompt] = useState(saved.systemPrompt);
  const [temperature, setTemperature] = useState(saved.temperature);
  const [maxTokens, setMaxTokens] = useState(saved.maxTokens);
  const [maxInputTokens, setMaxInputTokens] = useState(saved.maxInputTokens);
  const [searchProvider, setSearchProvider] = useState(saved.searchProvider);
  const [searxngUrl, setSearxngUrl] = useState(saved.searxngUrl);
  const [aboutUser, setAboutUser] = useState(saved.aboutUser);
  const [voiceUrl, setVoiceUrl] = useState(saved.voiceUrl);
  const [voiceApiKey, setVoiceApiKey] = useState(saved.voiceApiKey);
  const [voiceModel, setVoiceModel] = useState(saved.voiceModel);
  const [test, setTest] = useState<TestInfo>({ status: "idle", models: [], hints: [] });
  const [testOk, setTestOk] = useState(false);
  const [voiceTest, setVoiceTest] = useState<TestInfo>({ status: "idle", models: [], hints: [] });
  const [voiceTestOk, setVoiceTestOk] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);
  const [clearedFlag, setClearedFlag] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const performClear = (): void => {
    void clearAllConversations().then(
      (ok) => {
        if (ok) {
          setClearedFlag(true);
          props.onCleared();
        }
      },
      () => void 0,
    );
  };

  // Complete reset: wipe the saved settings + all chats, then refresh the page so
  // the app boots fresh (setup card + empty sidebar). The ref skips the
  // unsaved-changes beforeunload warning during the reload.
  const resettingRef = useRef(false);

  const performReset = (): void => {
    resettingRef.current = true;
    resetSettings();
    void clearAllConversations().finally(() => {
      window.location.reload();
    });
  };

  const [baseline, setBaseline] = useState({
    baseUrl: saved.baseUrl,
    apiKey: saved.apiKey,
    model: saved.model,
    systemPrompt: saved.systemPrompt,
    aboutUser: saved.aboutUser,
    temperature: saved.temperature,
    maxTokens: saved.maxTokens,
    maxInputTokens: saved.maxInputTokens,
    searchProvider: saved.searchProvider,
    searxngUrl: saved.searxngUrl,
    voiceUrl: saved.voiceUrl,
    voiceApiKey: saved.voiceApiKey,
    voiceModel: saved.voiceModel,
  });

  const dirty =
    baseline.baseUrl !== baseUrl ||
    baseline.apiKey !== apiKey ||
    baseline.model !== model ||
    baseline.systemPrompt !== systemPrompt ||
    baseline.aboutUser !== aboutUser ||
    baseline.temperature !== temperature ||
    baseline.maxTokens !== maxTokens ||
    baseline.maxInputTokens !== maxInputTokens ||
    baseline.searchProvider !== searchProvider ||
    baseline.searxngUrl !== searxngUrl ||
    baseline.voiceUrl !== voiceUrl ||
    baseline.voiceApiKey !== voiceApiKey ||
    baseline.voiceModel !== voiceModel;

  const models = test.models.length > 0 ? test.models : storedModels;
  const pickedModel = model === "" && models.length > 0 ? models[0] : model;

  // Advertised token limits for the picked model (null when the server sent
  // none - the Generation card then falls back to its 256k/32k defaults).
  const limits = exportedModelLimits();
  const pickedLimits = limits[pickedModel] ?? null;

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
      maxInputTokens: maxInputTokens,
      searchProvider: searchProvider,
      searxngUrl: searxngUrl,
      voiceUrl: voiceUrl,
      voiceApiKey: voiceApiKey,
      voiceModel: voiceModel,
    };
    if (test.status !== "idle") {
      next.connectionTested = testOk;
    }
    void saveSettings(next);
    setBaseline({ baseUrl, apiKey, model, systemPrompt, aboutUser, temperature, maxTokens, maxInputTokens, searchProvider, searxngUrl, voiceUrl, voiceApiKey, voiceModel });
    setConfirmLeave(false);
    setSavedFlag(true);
    props.notify("Settings saved.", <Save className="size-4" />, "ok");
  };

  const discard = (): void => {
    setBaseUrl(baseline.baseUrl);
    setApiKey(baseline.apiKey);
    setModel(baseline.model);
    setSystemPrompt(baseline.systemPrompt);
    setAboutUser(baseline.aboutUser);
    setTemperature(baseline.temperature);
    setMaxTokens(baseline.maxTokens);
    setMaxInputTokens(baseline.maxInputTokens);
    setSearchProvider(baseline.searchProvider);
    setSearxngUrl(baseline.searxngUrl);
    setVoiceUrl(baseline.voiceUrl);
    setVoiceApiKey(baseline.voiceApiKey);
    setVoiceModel(baseline.voiceModel);
  };

  const requestClose = (): void => {
    if (dirty) {
      setConfirmLeave(true);
      return;
    }
    props.onClose();
  };

  const jumpTo = (id: string): void => {
    document.getElementById("settings-" + id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const restore = (file: File): void => {
    void restoreBackupFile(file).then(
      (result) => {
        props.notify(result.message, <FileUp className="size-4" />, result.chatsChanged || result.settingsRestored ? "ok" : "bad");
        if (result.settingsRestored) {
          const loaded = loadSettings();
          setBaseUrl(loaded.baseUrl);
          setApiKey(loaded.apiKey);
          setModel(loaded.model);
          setSystemPrompt(loaded.systemPrompt);
          setAboutUser(loaded.aboutUser);
          setTemperature(loaded.temperature);
          setMaxTokens(loaded.maxTokens);
          setMaxInputTokens(loaded.maxInputTokens);
          setSearchProvider(loaded.searchProvider);
          setSearxngUrl(loaded.searxngUrl);
          setVoiceUrl(loaded.voiceUrl);
          setVoiceApiKey(loaded.voiceApiKey);
          setVoiceModel(loaded.voiceModel);
          setBaseline({
            baseUrl: loaded.baseUrl,
            apiKey: loaded.apiKey,
            model: loaded.model,
            systemPrompt: loaded.systemPrompt,
            aboutUser: loaded.aboutUser,
            temperature: loaded.temperature,
            maxTokens: loaded.maxTokens,
            maxInputTokens: loaded.maxInputTokens,
            searchProvider: loaded.searchProvider,
            searxngUrl: loaded.searxngUrl,
            voiceUrl: loaded.voiceUrl,
            voiceApiKey: loaded.voiceApiKey,
            voiceModel: loaded.voiceModel,
          });
          setSavedFlag(true);
        }
        if (result.chatsChanged) {
          props.onChatsChanged();
        }
      },
      () => {
        props.notify("Restore failed - the file could not be read.", <FileUp className="size-4" />, "bad");
      },
    );
  };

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

  // Ctrl/Cmd+S saves when there are unsaved changes.
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (dirty) {
          save();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  });

  // Warn before closing or reloading the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) {
      return;
    }
    const warn = (event: BeforeUnloadEvent): void => {
      if (resettingRef.current === true) {
        return;
      }
      event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty]);

  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-background">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 pb-2.5 pl-4 pr-14 pt-3 md:pb-3 md:pl-6 md:pr-16 md:pt-4">
            <div className="flex items-center gap-3">
              <button className={secondaryButton} type="button" onClick={requestClose}>
                <ArrowLeft className="size-4" />
                Back to chat
              </button>
              <h1 className="text-xl font-semibold text-foreground">Settings</h1>
            </div>
            <nav className="flex flex-wrap gap-1.5" aria-label="Settings sections">
              {NAV.map((item) => {
                return (
                  <button
                    key={item.id}
                    className="cursor-pointer rounded-full border border-border px-3 py-1 text-xs text-muted transition-colors hover:bg-hover hover:text-foreground"
                    type="button"
                    onClick={() => {
                      jumpTo(item.id);
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 pb-28 pt-6">
          <p className="text-sm text-muted">Everything stays in your browser. Changes are only stored when you press Save (or Ctrl+S).</p>

          <SettingsConnectionCard
            baseUrl={baseUrl}
            apiKey={apiKey}
            test={test}
            setBaseUrl={setBaseUrl}
            setApiKey={setApiKey}
            setTest={setTest}
            setTestOk={setTestOk}
          />
          <SettingsModelCard
            model={model}
            models={models}
            pickedModel={pickedModel}
            setModel={setModel}
          />
          <SettingsBehaviorCard
            systemPrompt={systemPrompt}
            aboutUser={aboutUser}
            setSystemPrompt={setSystemPrompt}
            setAboutUser={setAboutUser}
          />
          <SettingsGenerationCard
            temperature={temperature}
            maxTokens={maxTokens}
            maxInputTokens={maxInputTokens}
            contextLimit={pickedLimits?.contextLength ?? null}
            outputLimit={pickedLimits?.maxOutputTokens ?? null}
            setTemperature={setTemperature}
            setMaxTokens={setMaxTokens}
            setMaxInputTokens={setMaxInputTokens}
          />
          <SettingsSearchCard
            searchProvider={searchProvider}
            searxngUrl={searxngUrl}
            setSearchProvider={setSearchProvider}
            setSearxngUrl={setSearxngUrl}
          />
          <SettingsVoiceCard
            voiceUrl={voiceUrl}
            voiceApiKey={voiceApiKey}
            voiceModel={voiceModel}
            test={voiceTest}
            setVoiceUrl={setVoiceUrl}
            setVoiceApiKey={setVoiceApiKey}
            setVoiceModel={setVoiceModel}
            setTest={setVoiceTest}
            setTestOk={setVoiceTestOk}
          />
          <SettingsBackupCard
            notify={props.notify}
            restore={restore}
          />
          <SettingsDangerCard
            clearedFlag={clearedFlag}
            setClearedFlag={setClearedFlag}
            onAskClear={props.onAskClear}
            performClear={performClear}
            onAskReset={props.onAskReset}
            performReset={performReset}
          />
        </div>
      </div>

      <SettingsBar
        confirmLeave={confirmLeave}
        dirty={dirty}
        savedFlag={savedFlag}
        onClose={props.onClose}
        save={save}
        discard={discard}
        setConfirmLeave={setConfirmLeave}
      />
    </div>
  );
}

export { SettingsPage };
