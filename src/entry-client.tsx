import { hydrate, render } from 'solid-js/web';
import App from './App';
// DESIGNER OFF: import App, { isDesigner } from './App';
// DESIGNER OFF: import { site } from './shared/content';
import { pickFor, shopDay } from './shared/daily';
import './styles.css';

const root = document.getElementById('root')!;
const path = window.location.pathname;
// The page says which bouquet it was built to open with, so the two always agree.
const firstHero = Number(document.querySelector<HTMLElement>('.hero')?.dataset.first ?? pickFor(shopDay()));
const view = () => <App path={path} firstHero={firstHero} />;
// DESIGNER OFF: put this block back in front of the next line, as `} else if`.
// if (isDesigner(path)) {
//   // Loaded only here, so the home page stays small.
//   import('./designer/Designer').then(({ Designer }) => {
//     root.textContent = '';
//     render(() => <Designer />, root);
//   }).catch(() => {
//     const status = document.getElementById('designer-status');
//     if (status) status.textContent = `The designer didn’t load. Refresh the page, or email us at ${site.email}.`;
//   });
if (root.childElementCount) hydrate(view, root);
else render(view, root);
