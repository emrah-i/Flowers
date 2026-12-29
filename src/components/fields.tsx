import { For, Show, type JSX, type ParentProps } from 'solid-js';
import { Icon, type IconName } from './Icon';

/** Label, control and error. The control must use id={name} and the matching aria attributes. */
export function Field(props: ParentProps<{ name: string; label: JSX.Element; error?: string; class?: string }>) {
  return <div class={props.class}>
    <label class="field-label" for={props.name}>{props.label}</label>
    {props.children}
    <FieldError name={props.name} error={props.error} />
  </div>;
}

export function FieldError(props: { name: string; error?: string }) {
  return <Show when={props.error}><p class="field-error" id={`${props.name}-error`}>{props.error}</p></Show>;
}

export const invalid = (name: string, error?: string) => ({
  'aria-invalid': error ? true as const : undefined,
  'aria-describedby': error ? `${name}-error` : undefined,
});

export function Choices<T extends string>(props: {
  name: string; legend: string; value: T; onChange: (value: T) => void;
  options: readonly { value: T; label: string; icon: IconName }[];
}) {
  return <fieldset>
    <legend class="field-label">{props.legend}</legend>
    <div class="choices">
      <For each={props.options}>{option => <label class="choice">
        <input type="radio" name={props.name} value={option.value} checked={props.value === option.value}
          onChange={() => props.onChange(option.value)} />
        <span><Icon name={option.icon} size={16} />{option.label}</span>
      </label>}</For>
    </div>
  </fieldset>;
}
