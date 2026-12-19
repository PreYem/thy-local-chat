// Settings card: LLM endpoint URL, API key (SecretInput with its own single
// reveal toggle) and test action wired to lib/connection.ts testConnection.
import { PlayCircle } from "lucide-react";
import { testConnection } from "../../lib/connection";
import { normalizeBaseUrl } from "../../lib/llmClient";
import { TestStatus } from "../../components/chat/TestStatus";
import { Section, Field, inputClass, secondaryButton, SecretInput } from "./SettingsPrimitives";
import type { TestInfo } from "./SettingsPrimitives";

export function SettingsConnectionCard(props: {
  baseUrl: string;
  apiKey: string;
  test: TestInfo;
  setBaseUrl: (value: string) => void;
  setApiKey: (value: string) => void;
  setTest: (value: TestInfo) => void;
  setTestOk: (value: boolean) => void;
}) {
  return (
    <Section id="connection" title="Connection" description="The address of your local LLM server (OpenAI-compatible).">
      <Field label="Server address">
        <input
          className={inputClass}
          type="text"
          value={props.baseUrl}
          placeholder="localhost:8080"
          onChange={(event) => {
            props.setBaseUrl(event.target.value);
          }}
          onBlur={() => {
            props.setBaseUrl(normalizeBaseUrl(props.baseUrl));
          }}
        />
      </Field>
      <Field label="API key" hint="Optional. Stored only in this browser and sent only to the address above. Don't paste real cloud keys here.">
        <SecretInput value={props.apiKey} onChange={props.setApiKey} ariaLabel="API key" />
      </Field>
      <button
        className={secondaryButton}
        type="button"
        disabled={props.test.status === "testing"}
        onClick={() => {
          props.setTest({ status: "testing", models: [], hints: [] });
          void testConnection(props.baseUrl, props.apiKey, false, (ok, fetched, hints, _tested) => {
            props.setTestOk(ok);
            props.setTest(ok ? { status: "ok", models: fetched, hints: [] } : { status: "fail", models: [], hints: hints });
          });
        }}
      >
        <PlayCircle className="size-4" />
        {props.test.status === "testing" ? "Testing..." : "Test connection"}
      </button>
      <TestStatus test={props.test} />
    </Section>
  );
}
