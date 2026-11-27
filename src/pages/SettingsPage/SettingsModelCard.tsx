// Settings card: pick the active model from the fetched list (Check icon marks it).
import { Check } from "lucide-react";
import { Section, Field, inputClass } from "./SettingsPrimitives";

export function SettingsModelCard(props: {
  model: string;
  models: string[];
  pickedModel: string;
  setModel: (value: string) => void;
}) {
  return (
    <Section id="model" title="Model" description={props.pickedModel === "" ? "No model yet. Test the connection to load the list." : "Using: " + props.pickedModel}>
      {props.models.length === 0 ? (
        <Field label="Model name" hint="Type the exact model id, or test the connection above to pick from a list.">
          <input
            className={inputClass}
            type="text"
            value={props.model}
            placeholder="e.g. qwen3.8-flash-next-coder-iq1_m"
            onChange={(event) => {
              props.setModel(event.target.value);
            }}
          />
        </Field>
      ) : (
        <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Model">
          {props.models.map((name) => {
            const chosen = name === props.pickedModel;
            const rowClass =
              "flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-hover " +
              (chosen ? "border-muted bg-hover text-foreground" : "border-border text-muted");
            return (
              <button
                key={name}
                className={rowClass}
                type="button"
                role="radio"
                aria-checked={chosen}
                onClick={() => {
                  props.setModel(name);
                }}
              >
                <span className="truncate">{name}</span>
                {chosen ? <Check className="size-4 shrink-0" /> : null}
              </button>
            );
          })}
        </div>
      )}
    </Section>
  );
}
