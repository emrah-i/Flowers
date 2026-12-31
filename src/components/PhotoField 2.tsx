import { createSignal, Show } from 'solid-js';
import { Icon } from './Icon';

/** One example photo, made smaller on the customer’s own device. It reaches the owner by email and is never stored. */
export function PhotoField(props: { value: string; onChange: (photo: string) => void; onBusy: (busy: boolean) => void }) {
  const [error, setError] = createSignal('');
  const [busy, setBusy] = createSignal(false);
  let input!: HTMLInputElement;
  let turn = 0;
  const work = (value: boolean) => { setBusy(value); props.onBusy(value); };

  async function choose(file?: File) {
    if (!file) return;
    const mine = ++turn;
    setError('');
    work(true);
    try {
      const { shrinkPhoto } = await import('../lib/photo');
      const photo = await shrinkPhoto(file);
      if (mine === turn) props.onChange(photo);
    } catch {
      if (mine === turn) setError('We couldn’t open that photo. Try a JPG or PNG, or a screenshot of it.');
    } finally { if (mine === turn) work(false); input.value = ''; }
  }
  return <div>
    <label class="field-label" for="photo">Example photo <span class="font-normal">(optional)</span></label>
    <div class="photo-field" data-filled={props.value ? '' : undefined}>
      {/* No name, so the browser never sends the original file. */}
      <input ref={input} id="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-describedby={error() ? 'photo-hint photo-error' : 'photo-hint'} aria-invalid={error() ? true : undefined}
        onChange={event => void choose(event.currentTarget.files?.[0])} />
      <Show when={props.value} fallback={<Icon name="photo" size={22} />}>{photo => <img src={`data:image/jpeg;base64,${photo()}`} alt="Your example" />}</Show>
      <span aria-hidden="true"><b>{busy() ? 'Opening your photo…' : props.value ? 'Change the photo' : 'Add a photo'}</b></span>
    </div>
    <Show when={props.value}><button type="button" class="photo-remove" onClick={() => { props.onChange(''); input.focus(); }}>Remove the photo</button></Show>
    <p class="field-note" id="photo-hint">A bouquet you like, or colors to match. We only use it for your request.</p>
    <p class="sr-only" role="status">{busy() ? 'Opening your photo' : props.value ? 'Photo added' : ''}</p>
    <Show when={error()}><p class="field-error" id="photo-error" role="alert">{error()}</p></Show>
  </div>;
}
