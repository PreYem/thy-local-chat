// Settings card: behavior toggles (system prompt / about-me fields) built on
// SettingsPrimitives Section/Field helpers.
import { Section, Field, inputClass } from "./SettingsPrimitives";

export function SettingsBehaviorCard(props: {
  systemPrompt: string;
  aboutUser: string;
  setSystemPrompt: (value: string) => void;
  setAboutUser: (value: string) => void;
}) {
  return (
    <Section id="behavior" title="Behavior" description="Instructions the model gets with every conversation.">
      <Field label="System prompt" hint={props.systemPrompt.length.toLocaleString() + " characters. How the model should behave."}>
        <textarea
          className={inputClass + " h-58 resize-y"}
          value={props.systemPrompt}
          onChange={(event) => {
            props.setSystemPrompt(event.target.value);
          }}
        />
      </Field>
      <Field label="About you" hint="Who you are, what to call you, background the model should remember.">
        <textarea
          className={inputClass + " h-28 resize-y"}
          value={props.aboutUser}
          onChange={(event) => {
            props.setAboutUser(event.target.value);
          }}
        />
      </Field>
    </Section>
  );
}
