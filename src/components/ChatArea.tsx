import { useState } from "react";
import { listModels, normalizeBaseUrl, connectionIssueHints } from "../lib/llmClient";
import { loadSettings, saveSettings } from "../lib/storage";
import type { Settings } from "../lib/storage";
import { OnboardingCard } from "./OnboardingCard";
import { ConnectionToast } from "./ConnectionToast";

type CardState = {
  settings: Settings;
  status: "idle" | "testing" | "ok" | "fail";
  models: string[];
  hints: string[];
};

let autoCheckStarted = false;

function ChatArea(props: { light: boolean }) {
  const [cardState, setCardState] = useState<CardState>({
    settings: loadSettings(),
    status: "idle",
    models: [],
    hints: [],
  });
  const [autoToast, setAutoToast] = useState(false);

  if (autoCheckStarted === false) {
    autoCheckStarted = true;
    const saved = loadSettings();
    void listModels(saved.baseUrl, saved.apiKey).then(
      () => {
        if (saved.connectionTested === false) {
          const tested: Settings = {
            ...saved,
            baseUrl: normalizeBaseUrl(saved.baseUrl),
            connectionTested: true,
          };
          void saveSettings(tested);
          setCardState((current) => {
            return { ...current, settings: tested };
          });
        }
      },
      () => {
        setAutoToast(true);
      },
    );
  }

  const runTest = (url: string, apiKey: string) => {
    setCardState((current) => {
      return { ...current, status: "testing", models: [], hints: [] };
    });
    const saved0 = loadSettings();
    const key = apiKey === "" ? saved0.apiKey : apiKey;
    void listModels(url, key).then(
      (models) => {
        const saved = loadSettings();
        const tested: Settings = {
          ...saved,
          baseUrl: normalizeBaseUrl(url),
          apiKey: key,
          connectionTested: true,
        };
        void saveSettings(tested);
        setCardState((current) => {
          return { ...current, settings: tested, status: "ok", models: models };
        });
      },
      (_error) => {
        setCardState((current) => {
          return { ...current, status: "fail", hints: connectionIssueHints(url) };
        });
      },
    );
  };

  const showOnboarding = cardState.settings.connectionTested === false;

  return (
    <div className="flex-1 overflow-y-auto overflow-x-hidden">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-3 px-4 py-6">
        {showOnboarding ? (
          <OnboardingCard
            baseUrl={cardState.settings.baseUrl}
            apiKey={cardState.settings.apiKey}
            light={props.light}
            status={cardState.status}
            models={cardState.models}
            hints={cardState.hints}
            onTest={runTest}
          />
        ) : null}
      </div>
      {showOnboarding === false && autoToast ? (
        <ConnectionToast baseUrl={cardState.settings.baseUrl} light={props.light} />
      ) : null}
    </div>
  );
}

export { ChatArea };