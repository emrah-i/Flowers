/** Scrolling and drawing that only the browser can do. Both return a function that stops them. */

function goTo(id: string, behavior: ScrollBehavior) {
  const target = document.getElementById(id);
  if (!target) return false;
  target.scrollIntoView({ behavior, block: 'start' });
  // The next Tab carries on from here, as it would after a normal link.
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  return true;
}

/** Links within the page scroll there smoothly and leave the address alone. */
export function scrollLinks() {
  const forget = () => history.replaceState(history.state, '', location.pathname + location.search);
  if (location.hash && goTo(location.hash.slice(1), 'instant')) forget();
  const follow = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (link && goTo(link.hash.slice(1), calm ? 'instant' : 'smooth')) event.preventDefault();
  };
  document.addEventListener('click', follow);
  return () => document.removeEventListener('click', follow);
}

/** Ribbons below the screen wait undrawn, then draw themselves once they are well in view. */
export function drawRibbons() {
  const watch = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) if (isIntersecting) { target.classList.remove('undrawn'); watch.unobserve(target); }
  }, { rootMargin: '0px 0px -20% 0px' });
  for (const ribbon of document.querySelectorAll('[data-draw]')) if (ribbon.getBoundingClientRect().top > innerHeight * .8) {
    ribbon.classList.add('undrawn');
    watch.observe(ribbon);
  }
  return () => watch.disconnect();
}
