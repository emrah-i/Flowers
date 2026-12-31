import { createSignal, For } from 'solid-js';
import { faqs } from '../shared/content';
import { Fold } from './Fold';
import { Icon } from './Icon';

/** One answer at a time: opening another closes the last. */
export function Faq() {
  const [open, setOpen] = createSignal(-1);
  return <div class="faq">
    <For each={faqs}>{(item, index) => <Fold open={open() === index()} onChange={next => setOpen(next ? index() : -1)}
      summary={<><span>{item.question}</span><Icon name="plus" size={16} /></>}>
      <p>{item.answer}</p>
    </Fold>}</For>
  </div>;
}
