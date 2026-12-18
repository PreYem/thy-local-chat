// Settings card: generation sliders (temperature, max input/output/thinking tokens)
// via SettingsPrimitives SliderField. The token budgets are applied to every
// request: max input trims older turns client-side, max output is sent as
// max_tokens, max thinking is sent as reasoning_budget_tokens (llama.cpp).
import { Section, SliderField } from "./SettingsPrimitives";

export function SettingsGenerationCard(props: {
  temperature: number;
  maxTokens: number;
  maxInputTokens: number;
  maxThinkingTokens: number;
  setTemperature: (value: number) => void;
  setMaxTokens: (value: number) => void;
  setMaxInputTokens: (value: number) => void;
  setMaxThinkingTokens: (value: number) => void;
}) {
  return (
    <Section id="generation" title="Generation" description="Fine-tune how the model writes its replies and how much it may think.">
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
        hint="Approximate context budget per request. Older messages are trimmed to fit (a note shows when it happens). 0 = no trimming."
        value={props.maxInputTokens}
        min={0}
        max={65536}
        step={1024}
        onChange={props.setMaxInputTokens}
      />
      <SliderField
        label="Max output tokens"
        hint="The longest reply the model may write."
        value={props.maxTokens}
        min={256}
        max={16384}
        step={256}
        onChange={props.setMaxTokens}
      />
      <SliderField
        label="Max thinking tokens"
        hint="Caps the model's thinking per request (llama.cpp reasoning_budget_tokens; ignored by servers that don't support it). 0 = no cap."
        value={props.maxThinkingTokens}
        min={0}
        max={8192}
        step={128}
        onChange={props.setMaxThinkingTokens}
      />
    </Section>
  );
}