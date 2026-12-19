// Settings card: generation sliders (temperature, max input/output tokens) via
// SettingsPrimitives SliderField. The budgets are applied to every request:
// max input trims older turns client-side, max output is sent as max_tokens.
//
// Token limits come from the server when it advertises them (llmClient's
// ModelLimits cache): the max-input slider tops out at the model's context
// window, the max-output slider at its reported generation cap. When the server
// reports nothing, the app defaults apply: 256k context, 32k output.
//
// Thinking is NOT capped by a token budget anymore. It is controlled by the
// thinking LEVEL (Off/Low/Medium/High) via reasoning_effort, so a hard
// reasoning_budget_tokens cap would squeeze the answer at higher levels. The
// old "Max thinking tokens" slider was removed for that reason.
import { Section, SliderField } from "./SettingsPrimitives";
import { DEFAULT_CONTEXT_TOKENS, DEFAULT_OUTPUT_TOKENS } from "../../lib/llmClient";

export function SettingsGenerationCard(props: {
  temperature: number;
  maxTokens: number;
  maxInputTokens: number;
  /** Advertised context window for the picked model; null when unknown. */
  contextLimit: number | null;
  /** Advertised output cap for the picked model; null when unknown. */
  outputLimit: number | null;
  setTemperature: (value: number) => void;
  setMaxTokens: (value: number) => void;
  setMaxInputTokens: (value: number) => void;
}) {
  const contextMax = props.contextLimit !== null ? props.contextLimit : DEFAULT_CONTEXT_TOKENS;
  const outputMax = props.outputLimit !== null ? props.outputLimit : DEFAULT_OUTPUT_TOKENS;

  return (
    <Section id="generation" title="Generation" description="Fine-tune how the model writes its replies. Thinking depth is set by the thinking level next to the input.">
      <SliderField
        label="Temperature"
        hint="Lower is more focused and predictable, higher is more creative."
        value={props.temperature}
        min={0}
        max={2}
        step={0.05}
        onChange={props.setTemperature}
      />
      <SliderField
        label="Max input tokens"
        hint={
          props.contextLimit !== null
            ? `The model's context window is ${props.contextLimit.toLocaleString()} tokens. Older messages are trimmed to fit (a note shows when it happens). 0 = no trimming.`
            : "Approximate context budget per request. Older messages are trimmed to fit (a note shows when it happens). 0 = no trimming."
        }
        value={props.maxInputTokens}
        min={0}
        max={contextMax}
        step={1024}
        onChange={props.setMaxInputTokens}
      />
      <SliderField
        label="Max output tokens"
        hint={
          props.outputLimit !== null
            ? `The model's generation cap is ${props.outputLimit.toLocaleString()} tokens. The longest reply the model may write.`
            : "The longest reply the model may write."
        }
        value={props.maxTokens}
        min={256}
        max={outputMax}
        step={256}
        onChange={props.setMaxTokens}
      />
    </Section>
  );
}