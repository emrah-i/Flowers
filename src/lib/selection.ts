import { createSignal } from 'solid-js';

/** The item chosen in the request form. Bouquet cards set it before jumping there. */
export const [selectedItem, selectItem] = createSignal('');
