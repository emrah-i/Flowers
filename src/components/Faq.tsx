import { For } from 'solid-js';
import { faqs } from '../shared/content';
import { Icon } from './Icon';

export function Faq() {
  return <div class="faq">
    <For each={faqs}>{item => <details name="faq">
      <summary><span>{item.question}</span><Icon name="plus" size={16} /></summary>
      <p>{item.answer}</p>
    </details>}</For>
  </div>;
}
