import { createSignal, For, onMount, Show } from 'solid-js';
import { selectedItem, selectItem } from '../lib/selection';
import { createSubmission } from '../lib/submission';
import { bouquets, price, requestItems, site } from '../shared/content';
import { customItem, noteLimit, validateFields } from '../shared/inquiry';
import type { Method } from '../shared/validate';
import { Choices, Field, FieldError, invalid } from './fields';
import { Icon } from './Icon';
import { PhotoField } from './PhotoField';

const contactFields = {
  text: { label: 'Mobile number', type: 'tel', autocomplete: 'tel', placeholder: '(301) 555-0123' },
  whatsapp: { label: 'WhatsApp number', type: 'tel', autocomplete: 'tel', placeholder: '(301) 555-0123' },
  email: { label: 'Email address', type: 'email', autocomplete: 'email', placeholder: 'name@example.com' },
} as const;
const replies = { text: 'text you', whatsapp: 'message you on WhatsApp', email: 'email you' };

/** Pass `design` to send a finished design instead of asking what they would like. */
export function RequestForm(props: { design?: string }) {
  const [photo, setPhoto] = createSignal('');
  const [opening, setOpening] = createSignal(false);
  const form = createSubmission(validateFields, { photo });
  const [receive, setReceive] = createSignal<'pickup' | 'delivery'>('pickup');
  const [method, setMethod] = createSignal<Method>('text');
  const [today, setToday] = createSignal<string>();
  const from = () => bouquets.find(item => item.id === selectedItem())?.from;
  onMount(() => setToday(new Date().toLocaleDateString('en-CA')));

  return <Show when={!form.sent()} fallback={<div role="status" class="request-sent">
      <Icon name="check" size={28} class="text-leaf" />
      <h3 id="request-sent" tabindex="-1">{form.sent()!.preview ? 'Preview Request Accepted' : 'Request Sent'}</h3>
      <p>{form.sent()!.preview
        ? 'This is a preview, so nothing was sent.'
        : `Thank you, ${form.sent()!.values.name}. We’ll ${replies[form.sent()!.values.method as Method]} within ${site.replyTime} to confirm the design, price, and time.`}</p>
      <button type="button" class="button button-quiet" onClick={() => { setPhoto(''); form.reset(); }}>Send Another Request</button>
    </div>}>
      <form method="post" action="/api/inquiries" aria-label="Flower request" novalidate aria-busy={form.sending()}
        onSubmit={form.submit} onFocusIn={form.startVerification}
        onInput={event => form.clearError((event.target as HTMLInputElement).name)}>
        <Show when={props.design === undefined} fallback={<>
          <input type="hidden" name="item" value={customItem} /><input type="hidden" name="design" value={props.design} />
        </>}><Field name="item" label="What would you like?" error={form.errors().item}>
          <select id="item" name="item" class="control" required {...invalid('item', form.errors().item)}
            onChange={event => selectItem(event.currentTarget.value)}>
            <option value="" selected={!selectedItem()}>Choose one</option>
            <For each={requestItems}>{item => <option value={item.id} selected={selectedItem() === item.id}>{item.name}</option>}</For>
          </select>
          {/* DESIGNER OFF: this Show had fallback={<p class="field-note">Rather choose each flower? <a class="inline-link" href="/design">Design your own</a></p>}. */}
          <Show when={from()}>{amount => <p class="field-hint">From {price(amount())}</p>}</Show>
        </Field></Show>
        <Field name="date" label="When do you need them?" error={form.errors().date}>
          <input id="date" name="date" type="date" class="control" required min={today()} {...invalid('date', form.errors().date)} />
        </Field>
        <div class="grid gap-4 sm:grid-cols-[1fr_9rem]">
          <Choices name="receive" legend="Pickup or delivery?" value={receive()} onChange={setReceive} options={[
            { value: 'pickup', label: 'Pickup', icon: 'pickup' },
            { value: 'delivery', label: 'Delivery', icon: 'delivery' },
          ]} />
          <Show when={receive() === 'delivery'}>
            <Field name="zip" label="Delivery ZIP" error={form.errors().zip}>
              <input id="zip" name="zip" class="control" inputmode="numeric" autocomplete="postal-code" maxlength={5} placeholder="20850" required {...invalid('zip', form.errors().zip)} />
            </Field>
          </Show>
        </div>
        <Field name="name" label="Your name" error={form.errors().name}>
          <input id="name" name="name" class="control" autocomplete="name" maxlength={100} required {...invalid('name', form.errors().name)} />
        </Field>
        <Choices name="method" legend="How should we reply?" value={method()} onChange={value => { setMethod(value); form.clearError('contact'); }} options={[
          { value: 'text', label: 'Text', icon: 'text' },
          { value: 'whatsapp', label: 'WhatsApp', icon: 'whatsapp' },
          { value: 'email', label: 'Email', icon: 'email' },
        ]} />
        <Field name="contact" label={contactFields[method()].label} error={form.errors().contact}>
          <input id="contact" name="contact" class="control" type={contactFields[method()].type} autocomplete={contactFields[method()].autocomplete}
            placeholder={contactFields[method()].placeholder} maxlength={254} required {...invalid('contact', form.errors().contact)} />
        </Field>
        <PhotoField value={photo()} onChange={setPhoto} onBusy={setOpening} />
        <Field name="note" label={<>{props.design === undefined ? 'Colors, budget' : 'Budget'}, or a card message <span class="font-normal">(optional)</span></>} error={form.errors().note}>
          <textarea id="note" name="note" class="control" rows={3} maxlength={noteLimit} {...invalid('note', form.errors().note)} />
        </Field>
        <div class="honeypot" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off" /></label></div>
        <div ref={form.widget} />
        <Show when={form.message()}><p class="form-message" role="alert">{form.message()}</p></Show>
        <button type="submit" class="button button-primary w-full" disabled={!form.ready() || form.sending() || opening()}>
          {form.sending() ? 'Sending…' : 'Send My Request'}
        </button>
        <p class="text-center text-sm">No payment now. We only use your details to reply to this request.</p>
        <FieldError name="method" error={form.errors().method} />
        <noscript><p class="form-message">This form needs JavaScript. You can also email us at {site.email}.</p></noscript>
      </form>
  </Show>;
}
