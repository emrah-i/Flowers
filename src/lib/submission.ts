import { createSignal, onCleanup, onMount } from 'solid-js';
import { site } from '../shared/content';
import type { FieldErrors, FieldName } from '../shared/inquiry';
import { preview } from './preview';
import { loadTurnstile } from './turnstile';

type Values = Record<FieldName, string>;
type Reply = { message?: string; fields?: FieldErrors; preview?: boolean; refreshToken?: boolean; newKey?: boolean };

/** The key only works on the live domain, and the local Worker doesn’t ask for a token. */
const siteKey = preview || import.meta.env.DEV ? '' : site.turnstileSiteKey;

/** Validation, spam check, sending and focus handling for the request form. `more` holds values that aren’t typed into the form. */
export function createSubmission(validate: (values: Values) => FieldErrors, more: Record<string, () => string> = {}) {
  const [ready, setReady] = createSignal(false);
  const [errors, setErrors] = createSignal<FieldErrors>({});
  const [message, setMessage] = createSignal('');
  const [sending, setSending] = createSignal(false);
  const [sent, setSent] = createSignal<{ values: Values; preview: boolean }>();
  let widgetHost: HTMLDivElement | undefined;
  let removeWidget: (() => void) | undefined;
  let widgetStarted = false;
  let token = '';
  let latest: { key: string; fingerprint: string } | undefined;

  onMount(() => setReady(true));
  onCleanup(() => removeWidget?.());

  async function startVerification(restart = false) {
    if (!siteKey || !widgetHost || (widgetStarted && !restart)) return;
    widgetStarted = true;
    token = '';
    removeWidget?.();
    removeWidget = undefined;
    try {
      const api = await loadTurnstile();
      const widget = api.render(widgetHost, {
        sitekey: siteKey,
        action: 'inquiry',
        appearance: 'interaction-only',
        callback: value => { token = value; },
        'error-callback': () => { token = ''; },
        'expired-callback': () => { token = ''; void startVerification(true); },
      });
      removeWidget = () => api.remove(widget);
    } catch {
      widgetStarted = false;
      setMessage(`The spam check didn’t load. Please refresh the page, or email ${site.email}.`);
    }
  }

  function focusField(form: HTMLFormElement, name: string) {
    queueMicrotask(() => form.querySelector<HTMLElement>(`[name="${name}"]:checked, [name="${name}"]:not([type="radio"]), [name="${name}"]`)?.focus());
  }

  function clearError(name: string) {
    if (!(name in errors())) return;
    const { [name as FieldName]: _, ...rest } = errors();
    setErrors(rest);
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (!ready() || sending()) return;
    const form = event.currentTarget as HTMLFormElement;
    const data = Object.fromEntries([...new FormData(form)].map(([name, value]) => [name, String(value).trim()])) as Values & { website?: string };
    const { website = '', ...values } = data;
    setMessage('');
    const found = validate(values as Values);
    setErrors(found);
    const [first] = Object.keys(found);
    if (first) return focusField(form, first);
    if (siteKey && !token) {
      void startVerification();
      return void setMessage('We’re finishing a quick spam check. Please press the button again in a moment.');
    }
    // The same details keep the same key, so a retry can never send twice.
    const added = Object.fromEntries(Object.entries(more).map(([name, value]) => [name, value()]).filter(([, value]) => value));
    const fingerprint = JSON.stringify([values, added]);
    if (latest?.fingerprint !== fingerprint) latest = { key: crypto.randomUUID(), fingerprint };
    setSending(true);
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, ...added, website, key: latest.key, token }),
        // A photo can take a while on a phone.
        signal: AbortSignal.timeout(Object.keys(added).length ? 60_000 : 15_000),
      });
      const reply = await response.json() as Reply;
      if (response.ok) {
        setSent({ values: values as Values, preview: !!reply.preview });
        latest = undefined;
        queueMicrotask(() => document.getElementById('request-sent')?.focus());
        return;
      }
      if (reply.newKey) latest = undefined;
      if (siteKey) void startVerification(true);
      const [invalid] = Object.keys(reply.fields ?? {});
      setErrors(reply.fields ?? {});
      if (invalid) focusField(form, invalid);
      else setMessage(reply.message || `Something went wrong. Please try again, or email ${site.email}.`);
    } catch {
      if (siteKey) void startVerification(true);
      setMessage(`We couldn’t reach the server. Check your connection and try again, or email ${site.email}.`);
    } finally {
      setSending(false);
    }
  }

  return {
    ready, errors, message, sending, sent, submit, clearError,
    startVerification: () => void startVerification(),
    widget: (element: HTMLDivElement) => { widgetHost = element; },
    reset: () => { setSent(undefined); setErrors({}); setMessage(''); },
  };
}
