// Settings card: generation sliders (temperature/max tokens) via SettingsPrimitives SliderField.
import { Section, SliderField } from "./SettingsPrimitives";

export function SettingsGenerationCard(props: {
  temperature: number;
  maxTokens: number;
  setTemperature: (value: number) => void;
  setMaxTokens: (value: number) => void;
}) {
  return (
    <Section id="generation" title="Generation" description="Fine-tune how the model writes its replies.">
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
        label="Max tokens"
        hint="The longest reply the model may write."
        value={props.maxTokens}
        min={256}
        max={16384}
        step={256}
        onChange={props.setMaxTokens}
      />
    </Section>
  );
}
