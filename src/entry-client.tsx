import { hydrate, render } from 'solid-js/web';
import App from './App';
import './styles.css';

const root = document.getElementById('root')!;
const view = () => <App path={window.location.pathname} />;
if (root.childElementCount) hydrate(view, root);
else render(view, root);
