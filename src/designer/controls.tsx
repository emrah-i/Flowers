import { Dynamic } from 'solid-js/web';
import { createEffect, createMemo, createSignal, For, on, onCleanup, Show, type JSX } from 'solid-js';

type Option<T extends string> = { id: T; name: string };
type Group<T extends string, O extends Option<T>> = { name: string; legend: string; hideLegend?: boolean; /** Shown even when there is only one to pick. */ always?: boolean; options: readonly O[]; value: T; onChange: (value: T) => void };

/** Every choice is a real radio group, so arrow keys and screen readers work without extra code. */
function Radios<T extends string, O extends Option<T>>(props: Group<T, O> & { class: string; item: string; children: (option: O) => JSX.Element }) {
  return <Show when={props.options.length > (props.always ? 0 : 1)}><fieldset class="d-group">
    <legend classList={{ 'field-label': true, 'sr-only': props.hideLegend }}>{props.legend}</legend>
    <div class={props.class}>
      <For each={props.options}>{option => <label class={props.item}>
        <input type="radio" name={`d-${props.name}`} value={option.id} checked={props.value === option.id} onChange={() => props.onChange(option.id)} />
        {props.children(option)}
      </label>}</For>
    </div>
  </fieldset></Show>;
}

export function Segments<T extends string>(props: Group<T, Option<T>>) {
  return <Radios {...props} class="d-segments" item="d-segment">{option => <span>{option.name}</span>}</Radios>;
}

export function Tiles<T extends string, O extends Option<T> & { line?: string }>(props: Group<T, O> & { picture: (id: T) => JSX.Element; kind?: string }) {
  return <Radios {...props} class={`d-tiles ${props.kind ?? ''}`} item="d-tile">{option => <span>
    <Show when={option.id !== 'none'} fallback={<svg class="d-none" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="13" /><path d="m11 29 18-18" /></svg>}>{props.picture(option.id)}</Show>
    <span><b>{option.name}</b><Show when={option.line}><small>{option.line}</small></Show></span>
  </span>}</Radios>;
}

export function Swatches<T extends string>(props: Group<T, Option<T> & { tone: string }>) {
  const chosen = () => props.options.find(option => option.id === props.value)?.name;
  return <Radios {...props} always class="d-swatches" item="d-swatch" legend={`${props.legend}: ${chosen()}`}>{option => <>
    <svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill={option.tone} /></svg><span class="sr-only">{option.name}</span>
  </>}</Radios>;
}

/** A short line of the customer’s own words. The bouquet follows once they pause, so it isn’t redrawn for every letter. */
export function Words(props: { name: string; label: string; value: string; limit: number; /** Room for a few lines. */ long?: boolean; hint: JSX.Element; clean: (value: string) => string; onChange: (value: string) => void; children?: (add: (text: string) => void) => JSX.Element }) {
  const [draft, setDraft] = createSignal(props.value);
  let timer: ReturnType<typeof setTimeout> | undefined;
  let input!: HTMLInputElement & HTMLTextAreaElement;
  const save = () => { clearTimeout(timer); timer = undefined; if (draft().trim() !== props.value) props.onChange(draft().trim()); };
  const type = (value: string) => {
    const next = props.clean(value.replace(/\s*\n\s*/g, ' '));
    setDraft(next);
    if (input.value !== next) input.value = next;
    clearTimeout(timer);
    timer = setTimeout(save, 450);
  };
  // A memo, so a change to another part of the design doesn’t wipe what is being typed here.
  const saved = createMemo(() => props.value);
  createEffect(on(saved, value => { if (value !== draft().trim()) { clearTimeout(timer); setDraft(value); } }, { defer: true }));
  onCleanup(() => { if (timer) save(); });
  return <div class="d-group">
    <label class="field-label" for={`d-${props.name}`}>{props.label}</label>
    <div class="d-words">
      <Dynamic component={props.long ? 'textarea' : 'input'} ref={input} id={`d-${props.name}`} class="control" value={draft()} autocomplete="off" aria-describedby={`d-${props.name}-hint`}
        onInput={(event: InputEvent) => { if (!event.isComposing) type(input.value); }} onCompositionEnd={() => type(input.value)} onChange={save} />
      {props.children?.(text => { type(input.value + text); input.focus(); })}
    </div>
    <p class="field-note" id={`d-${props.name}-hint`}>{props.hint} <span class="d-left">{[...draft()].length} of {props.limit}</span></p>
  </div>;
}
