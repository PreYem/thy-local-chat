// Connection test: probes an LLM endpoint (listModels), normalizes the base URL,
// saves settings on success, and reports ok/models/hints through a callback.
// Also refreshes the advertised token limits (llmClient.listModelLimits) so the
// Generation sliders can offer the model's real context/output caps.
import { listModels, listModelLimits, normalizeBaseUrl, connectionIssueHints } from "./llmClient";
import { loadSettings, saveSettings } from "./storage";
import type { Settings } from "./storage";

export function testConnection(
  url: string,
  key: string,
  save: boolean,
  onResult: (ok: boolean, models: string[], hints: string[], tested: Settings | null) => void,
): void {
  void listModels(url, key).then(
    (models) => {
      // Limits are a convenience: fetch them alongside the model list and never
      // let a failure here affect the connection result.
      void listModelLimits(url, key);
      if (save === false) {
        onResult(true, models, [], null);
        return;
      }
      const saved = loadSettings();
      const tested: Settings = {
        ...saved,
        baseUrl: normalizeBaseUrl(url),
        apiKey: key,
        connectionTested: true,
      };
      void saveSettings(tested);
      onResult(true, models, [], tested);
    },
    (_error) => {
      onResult(false, [], connectionIssueHints(url), null);
    },
  );
}
