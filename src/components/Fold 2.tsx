import { createEffect, on, onMount, type JSX } from 'solid-js';

/** A question that opens and closes smoothly. Without JavaScript it is a plain `details`, which works by itself. */
export function Fold(props: { summary: JSX.Element; open: boolean; onChange: (open: boolean) => void; class?: string; id?: string; children: JSX.Element }) {
  let box!: HTMLDetailsElement;
  let inner!: HTMLDivElement;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  onMount(() => { box.dataset.managed = ''; });
  createEffect(on(() => props.open, open => {
    if (open) {
      box.open = true;
      // Measured closed first, so there is something to open from.
      void inner.offsetHeight;
      box.dataset.expanded = '';
    } else {
      delete box.dataset.expanded;
      if (still()) box.open = false;
    }
  }, { defer: true }));
  return <details ref={box} class={`fold ${props.class ?? ''}`} id={props.id}
    // The browser opens it by itself when a search on the page finds something inside.
    onToggle={() => { if (box.open && !props.open && box.dataset.expanded === undefined && !inner.getAnimations().length) props.onChange(true); }}>
    <summary onClick={event => { event.preventDefault(); props.onChange(!props.open); }}>{props.summary}</summary>
    <div class="fold-body" ref={inner} onTransitionEnd={event => { if (event.target === inner && !props.open) box.open = false; }}><div>{props.children}</div></div>
  </details>;
}
