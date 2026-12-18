// Settings card: LLM endpoint URL, API key (eye/eye-off visibility) and test
// action wired to lib/connection.ts testConnection.
import { PlayCircle, Eye, EyeOff } from "lucide-react";
import { testConnection } from "../../lib/connection";
import { normalizeBaseUrl } from "../../lib/llmClient";
import { TestStatus } from "../../components/chat/TestStatus";
import { Section, Field, inputBase, inputClass, secondaryButton } from "./SettingsPrimitives";
import type { TestInfo } from "./SettingsPrimitives";

export function SettingsConnectionCard(props: {
  baseUrl: string;
  apiKey: string;
  showKey: boolean;
  test: TestInfo;
  setBaseUrl: (value: string) => void;
  setApiKey: (value: string) => void;
  setShowKey: (value: boolean) => void;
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
        <div className="relative">
          <input
            className={inputBase + " pl-3 pr-10"}
            type={props.showKey ? "text" : "password"}
            autoComplete="off"
            value={props.apiKey}
            onChange={(event) => {
              props.setApiKey(event.target.value);
            }}
          />
          <button
            className="absolute right-1.5 top-1/2 flex -translate-y-1/2 cursor-pointer items-center rounded-md p-1.5 text-muted transition-colors hover:bg-hover hover:text-foreground"
            type="button"
            aria-label={props.showKey ? "Hide API key" : "Show API key"}
            onClick={() => {
              props.setShowKey(!props.showKey);
            }}
          >
            {props.showKey ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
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
