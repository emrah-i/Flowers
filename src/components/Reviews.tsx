import { For, Show } from 'solid-js';
import { site } from '../shared/content';

/** Appears once real customer reviews are added to site.json. */
export function Reviews() {
  return <Show when={site.reviews.length}>
    <section class="reviews" aria-labelledby="reviews-title">
      <div class="shell section">
        <h2 id="reviews-title">Kind Words</h2>
        <ul role="list" class="review-list">
          <For each={site.reviews}>{review => <li>
            <blockquote>{review.text}</blockquote>
            <p>{review.name}<Show when={review.occasion}>, {review.occasion}</Show></p>
          </li>}</For>
        </ul>
      </div>
    </section>
  </Show>;
}
