import { createSignal, For } from 'solid-js';
import scans from '../content/picture-credits.json';
import { Fold } from './Fold';
import { Icon } from './Icon';

/** Some flowers in the computer pictures come from 3D scans shared under CC BY 4.0, which asks for this credit. Keep it as long as those pictures are on the site. */
export function PictureCredits() {
  const [open, setOpen] = createSignal(false);
  return <Fold class="picture-credits" open={open()} onChange={setOpen} summary={<><span>Picture credits</span><Icon name="chevron" size={12} /></>}>
    <p>Some flowers in these pictures were made from 3D scans, cropped and recolored. All are shared under <a class="inline-link" href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener">CC BY 4.0</a>.</p>
    <ul role="list"><For each={scans}>{({ title, by, id }) => <li><a href={`https://sketchfab.com/3d-models/${id}`} rel="noopener">{title}</a> by {by}</li>}</For></ul>
  </Fold>;
}
