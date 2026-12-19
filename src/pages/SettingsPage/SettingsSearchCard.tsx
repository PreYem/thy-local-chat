// Settings card: pick ONE free web-search provider (off / Wikipedia / SearXNG / DuckDuckGo
// via the free r.jina.ai Reader proxy), plus the SearXNG instance URL and a test button
// that confirms the instance actually answers the JSON search API. No paid/keyed options.
import { useState } from "react";
import { Check, PlayCircle, CircleCheck, CircleAlert } from "lucide-react";
import { Section, Field, inputClass, secondaryButton } from "./SettingsPrimitives";
import { testSearxng } from "../../lib/webSearch";

const PROVIDERS: { id: string; label: string }[] = [
  { id: "off", label: "Off - no web search" },
  { id: "wikipedia", label: "Wikipedia (free, zero setup)" },
  { id: "duckduckgo", label: "DuckDuckGo (free, via r.jina.ai proxy)" },
  { id: "searxng", label: "SearXNG (free, your own instance)" },
];

export function SettingsSearchCard(props: {
  searchProvider: string;
  searxngUrl: string;
  setSearchProvider: (value: string) => void;
  setSearxngUrl: (value: string) => void;
}) {
  const [testStatus, setTestStatus] = useState<"idle" | "testing" | "ok" | "fail">("idle");
  const [testHints, setTestHints] = useState<string[]>([]);

  const runTest = (): void => {
    setTestStatus("testing");
    void testSearxng(props.searxngUrl).then((result) => {
      setTestStatus(result.ok ? "ok" : "fail");
      setTestHints(result.hints);
    });
  };

  return (
    <Section
      id="search"
      title="Web search"
      description="All providers are free. Wikipedia needs no setup; SearXNG needs your own instance; DuckDuckGo runs through the free r.jina.ai proxy
      (its servers see the query)."
    >
      <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Web search provider">
        {PROVIDERS.map((entry) => {
          const chosen = entry.id === props.searchProvider;
          const rowClass =
            "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-hover " +
            (chosen ? "border-muted bg-hover text-foreground" : "border-border text-muted");
          return (
            <button
              key={entry.id}
              className={rowClass}
              type="button"
              role="radio"
              aria-checked={chosen}
              onClick={() => {
                props.setSearchProvider(entry.id);
                // A stale SearXNG result must not survive a provider change.
                setTestStatus("idle");
                setTestHints([]);
              }}
            >
              <span className="truncate">{entry.label}</span>
              {chosen ? <Check className="size-4 shrink-0" /> : null}
            </button>
          );
        })}
      </div>
      {props.searchProvider === "searxng" ? (
        <>
          <Field
            label="SearXNG instance URL"
            hint="Start the bundled local instance with the npm run searxng command, or point this at your own instance (JSON API + CORS required)."
          >
            <input
              className={inputClass}
              type="text"
              value={props.searxngUrl}
              placeholder="http://localhost:4000"
              onChange={(event) => {
                props.setSearxngUrl(event.target.value);
                // Editing the address invalidates any earlier test result.
                setTestStatus("idle");
                setTestHints([]);
              }}
            />
          </Field>
          <button
            className={secondaryButton}
            type="button"
            disabled={testStatus === "testing"}
            onClick={runTest}
          >
            <PlayCircle className="size-4" />
            {testStatus === "testing" ? "Testing..." : "Test SearXNG"}
          </button>
          {testStatus === "ok" ? (
            <div className="flex items-start gap-2 rounded-lg bg-emerald-100 px-3 py-2 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <CircleCheck className="mt-0.5 size-4 shrink-0" />
              <span className="text-sm">SearXNG instance is running - web search is good to go.</span>
            </div>
          ) : testStatus === "fail" ? (
            <div className="flex flex-col gap-2 rounded-lg bg-rose-100 px-3 py-2 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-300">
                <CircleAlert className="size-4 shrink-0" />
                <span className="text-sm font-medium">SearXNG test failed. Common causes:</span>
              </div>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {testHints.map((hint) => {
                  return <li key={hint}>{hint}</li>;
                })}
              </ul>
            </div>
          ) : null}
        </>
      ) : null}
    </Section>
  );
}