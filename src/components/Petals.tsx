import { For } from 'solid-js';

/** A few loose rose petals drifting down behind the words. They take their color from `--petal`, and stay away for people who prefer less motion. */
export function Petals() {
  return <div class="petals" aria-hidden="true"><For each={[0, 1, 2, 3, 4, 5, 6]}>{() => <i><b /></i>}</For></div>;
}
