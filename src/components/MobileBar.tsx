import { createSignal, onCleanup, onMount } from 'solid-js';

/** Phone-only action bar. Shows after the hero and steps aside once the form is on screen. */
export function MobileBar(props: { label: string }) {
  const [visible, setVisible] = createSignal(false);
  onMount(() => {
    const covered = new Set<Element>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) entry.isIntersecting ? covered.add(entry.target) : covered.delete(entry.target);
      setVisible(!covered.size);
    });
    for (const id of ['hero-actions', 'request', 'footer']) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }
    onCleanup(() => observer.disconnect());
  });
  return <div class="mobile-bar" data-visible={visible() ? '' : undefined} inert={!visible()}>
    <a class="button button-primary" href="#request">{props.label}</a>
    <a class="button button-quiet" href="#bouquets">Bouquets</a>
    {/* DESIGNER OFF: <a class="button button-quiet" href="/design">Design</a> */}
  </div>;
}
