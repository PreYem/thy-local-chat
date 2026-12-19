// Settings card: speech-to-text server for the composer's mic button (plan #30).
// URL/key fields + a model dropdown populated from the server's /models endpoint,
// plus a models/health test action wired to lib/voiceTranscription.ts. Neither the
// model nor the language is free text anymore: the dropdown only offers the models
// the server actually reports (fetched on open, after a test, and when the address
// changes), and the server auto-detects the language of every recording, so there
// is no language field. The mic button only appears once a server address is
// saved, so an empty URL keeps the composer clean.
import { useEffect, useState } from "react";
import { PlayCircle } from "lucide-react";
import { testVoiceConnection, fetchVoiceModels, normalizeVoiceBaseUrl } from "../../lib/voiceTranscription";
import { TestStatus } from "../../components/chat/TestStatus";
import { Section, Field, inputClass, secondaryButton, SecretInput } from "./SettingsPrimitives";
import type { TestInfo } from "./SettingsPrimitives";

export function SettingsVoiceCard(props: {
  voiceUrl: string;
  voiceApiKey: string;
  voiceModel: string;
  test: TestInfo;
  setVoiceUrl: (value: string) => void;
  setVoiceApiKey: (value: string) => void;
  setVoiceModel: (value: string) => void;
  setTest: (value: TestInfo) => void;
  setTestOk: (value: boolean) => void;
}) {
  const [serverModels, setServerModels] = useState<string[]>([]);

  // Keep the dropdown and the saved config in sync: when the server reports a
  // model list, select the saved model if it is on that list, otherwise the first
  // model the server offers - so the mic always transcribes with a real model id.
  const adoptServerModels = (models: string[]): void => {
    setServerModels(models);
    if (models.length > 0 && models.includes(props.voiceModel) === false) {
      props.setVoiceModel(models[0]);
    }
  };

  // Load the model list from the server (never throws; [] when unreachable).
  const refreshModels = (): void => {
    if (props.voiceUrl.trim() === "") {
      setServerModels([]);
      return;
    }
    void fetchVoiceModels(props.voiceUrl, props.voiceApiKey).then(adoptServerModels);
  };

  // Fetch the model list as soon as the card opens with a saved address.
  useEffect(() => {
    refreshModels();
  }, []);

  const runTest = (): void => {
    props.setTest({ status: "testing", models: [], hints: [] });
    void testVoiceConnection(props.voiceUrl, props.voiceApiKey).then((result) => {
      props.setTestOk(result.ok);
      if (result.ok === true) {
        adoptServerModels(result.models);
      }
      props.setTest(
        result.ok
          ? { status: "ok", models: result.models, hints: [] }
          : { status: "fail", models: [], hints: result.hints },
      );
    });
  };

  return (
    <Section
      id="voice"
      title="Voice input"
      description="A local speech-to-text server speaking the OpenAI-compatible /v1/audio/transcriptions contract - whisper.cpp server, OpenASR, or Handy once its Local API ships. Save a server address and a mic button appears in the chat composer: press it, speak, and the transcript lands in the message box. The mic needs a secure context: localhost or HTTPS."
    >
      <Field
        label="Voice server address"
        hint="e.g. http://127.0.0.1:24818 for a local STT server (whisper.cpp server, OpenASR, or the bundled faster-whisper test server). Leave empty to hide the mic button."
      >
        <input
          className={inputClass}
          type="text"
          value={props.voiceUrl}
          placeholder="http://127.0.0.1:24818"
          onChange={(event) => {
            props.setVoiceUrl(event.target.value);
          }}
          onBlur={() => {
            props.setVoiceUrl(normalizeVoiceBaseUrl(props.voiceUrl));
            refreshModels();
          }}
        />
      </Field>
      <Field label="API key" hint="Optional. Handy's proposed Local API wants a bearer token; most local servers ignore it. The bundled faster-whisper test server requires it - npm run stt uses 123456789. Stored only in this browser.">
        <SecretInput value={props.voiceApiKey} onChange={props.setVoiceApiKey} ariaLabel="API key" />
      </Field>
      <Field
        label="Model"
        hint="Fetched from the server's /models endpoint - pick from the list instead of typing. The server auto-detects the language of every recording, so no language setting is needed."
      >
        {serverModels.length > 0 ? (
          <select
            className={inputClass}
            value={props.voiceModel}
            onChange={(event) => {
              props.setVoiceModel(event.target.value);
            }}
          >
            {serverModels.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        ) : (
          <p className="py-1 text-sm text-muted">Run "Test voice server" to load the model list from your server.</p>
        )}
      </Field>
      <button
        className={secondaryButton}
        type="button"
        disabled={props.test.status === "testing"}
        onClick={runTest}
      >
        <PlayCircle className="size-4" />
        {props.test.status === "testing" ? "Testing..." : "Test voice server"}
      </button>
      <TestStatus test={props.test} />
    </Section>
  );
}