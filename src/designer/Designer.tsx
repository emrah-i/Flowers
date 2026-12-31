import { faArrowLeft, faCheck, faDownload, faLink, faMinus, faPlus, faRotateLeft, faShuffle } from '@fortawesome/free-solid-svg-icons';
import { batch, createEffect, createMemo, createSignal, For, Match, on, onCleanup, Show, Switch } from 'solid-js';
import { Glyph } from '../components/Icon';
import { Logo } from '../components/Logo';
import { RequestForm } from '../components/RequestForm';
import { site } from '../shared/content';
import {
  alongside, amounts, applyLook, availablePatterns, balance, bannerFits, boxShapes, cleanWriting, colors, decode, dress, encode, extras, fillerAmounts, fillers, firstDesign, flowerOf, flowers, glitters, greens, lettersFit, lookFits, looks, materials, maxParts,
  metalExtras, metals, mostButterflies, papers, partNames, patterns, recipe, ribbons, ribbonSizes, settle, signs, ties, toppers, total, typeOf, types, widthOf, withType, writing, type ColorId, type Design, type ExtraId, type FlowerId, type MaterialId, type Part,
} from '../shared/design';
import { Segments, Swatches, Tiles, Words } from './controls';
import './designer.css';
import { BloomPicture, BoxPicture, ExtraPicture, LookPicture, PaperPicture, RibbonPicture, RibbonSizePicture, SprigPicture, TiePicture, TypePicture } from './pictures';
import type { View } from './scene/bouquet';
import scans from './scene/scans.json';
import { address, disclaimer, savePicture, watermark } from './scene/studio';
import { Stage } from './Stage';

const materialOptions = (Object.keys(materials) as MaterialId[]).map(id => ({ id, name: materials[id].name, tone: materials[id].tones[0] }));
type Step = 'type' | 'flowers' | 'greenery' | 'finish' | 'details' | 'request';
/** What to add when someone asks for another kind of flower. */
const companions: Pick<Part, 'flower' | 'color'>[] = [
  { flower: 'ranunculus', color: 'cream' }, { flower: 'spray-rose', color: 'blush' }, { flower: 'rose', color: 'white' }, { flower: 'lisianthus', color: 'white' },
];

/** The chosen view is remembered on this device. Some private windows refuse to store anything, and then it starts from the side. */
const viewKey = 'se-floral-view';
function savedView(): View {
  try {
    const saved = localStorage.getItem(viewKey);
    return saved === 'top' || saved === 'free' ? saved : 'side';
  } catch { return 'side'; }
}
function keepView(view: View) {
  try { localStorage.setItem(viewKey, view); } catch { /* It still works for this visit. */ }
}

export function Designer() {
  const shared = new URLSearchParams(location.search).get('d');
  const [design, setDesign] = createSignal<Design>(decode(shared) ?? firstDesign);
  const [past, setPast] = createSignal<Design[]>([]);
  const [step, setStep] = createSignal<Step>('type');
  const [active, setActive] = createSignal(0);
  const [view, setView] = createSignal<View>(savedView());
  createEffect(on(view, keepView, { defer: true }));
  const [notice, setNotice] = createSignal(shared && !decode(shared) ? 'That link didn’t open, so here’s a design to start from.' : '');
  let heading: HTMLHeadingElement | undefined;
  let panel!: HTMLDivElement;

  const type = () => typeOf(design());
  /** Some wedding pieces have nothing to add, so they skip the details. */
  const steps = (): Step[] => ['type', 'flowers', 'greenery', 'finish', ...type().extras.length ? ['details' as const] : [], 'request'];
  const code = createMemo(() => encode(design()));
  const part = () => design().parts[Math.min(active(), design().parts.length - 1)];
  const finishName = () => ({ paper: 'Wrap', box: 'Box' } as Record<string, string>)[type().base] ?? 'Ribbon';
  const stepName = (id: Step) => ({ type: 'Type', flowers: 'Flowers', greenery: 'Greens', finish: finishName(), details: 'Details', request: 'Request' })[id];

  // The address always holds the design, so a refresh, bookmark or copied link brings it back.
  createEffect(on(code, value => history.replaceState(null, '', `/design?d=${value}`), { defer: !shared }));

  const update = (next: Design) => {
    if (encode(next) === code()) return;
    batch(() => { setPast(list => [...list.slice(-49), design()]); setDesign(next); setNotice(''); });
  };
  const change = (patch: Partial<Design>) => update(settle({ ...design(), ...patch }));
  const undo = () => {
    const last = past().at(-1);
    if (last) batch(() => { setDesign(last); setPast(list => list.slice(0, -1)); });
  };
  const setPart = (patch: Partial<Part>) => change({ parts: design().parts.map(item => item === part() ? { ...item, ...patch } : item) });
  /** Show each flower in the color already chosen, when it comes in that color. */
  const colorFor = (id: FlowerId): ColorId => { const { colors: list } = flowers.find(item => item.id === id)!; return list.includes(part().color) ? part().color : list[0]; };
  const room = () => type().max - total(design().parts);

  function setKinds(count: number) {
    const parts = design().parts.slice(0, count);
    while (parts.length < count) parts.push({ ...companions.find(option => !parts.some(item => item.flower === option.flower))!, stems: 1 });
    batch(() => { update(settle(balance({ ...design(), parts }))); setActive(Math.min(active(), count - 1)); });
  }
  function setFlower(id: FlowerId) {
    const flower = flowers.find(item => item.id === id)!;
    const current = part();
    // Bigger blooms need fewer stems, so the bouquet keeps its size.
    const stems = Math.max(1, Math.min(Math.round(current.stems * flowerOf(current).fill / flower.fill), current.stems + room()));
    setPart({ flower: id, stems, color: flower.colors.includes(current.color) ? current.color : flower.colors[0] });
  }
  /** The star sign this design came from, until something else changes. */
  const sign = () => signs.findIndex(({ look }) => encode(dress(design(), look)) === code());
  const letterRoom = () => lettersFit(design());
  const toggle = (id: ExtraId, on: boolean) => change({
    extras: extras.map(extra => extra.id).filter(extra => extra === id ? on : design().extras.includes(extra)),
    ...(id === 'card' && on && !design().note ? { note: 'For you' } : {}),
  });
  function go(next: Step) {
    setStep(next);
    queueMicrotask(() => {
      const top = panel.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(panel).scrollMarginTop);
      if (scrollY > top) scrollTo({ top, behavior: 'instant' });
      heading?.focus({ preventScroll: true });
    });
  }
  /** Good news leaves by itself. Problems stay until the next change, since they say what to do. */
  let leaving: ReturnType<typeof setTimeout> | undefined;
  function confirm(text: string) {
    clearTimeout(leaving);
    setNotice(text);
    leaving = setTimeout(() => { if (notice() === text) setNotice(''); }, 4000);
  }
  onCleanup(() => clearTimeout(leaving));
  // The words stay in place while the banner fades.
  const noticeText = createMemo<string>(last => notice() || last, '');
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(location.href);
      confirm('Link copied. Anyone with it can open this design.');
    } catch { setNotice('Copy the address at the top of your browser to share this design.'); }
  }
  async function save() {
    try { await savePicture(design()); confirm('Picture saved.'); } catch { setNotice('The picture didn’t save. Try a screenshot instead.'); }
  }
  const nextStep = () => steps()[steps().indexOf(step()) + 1];
  const lastStep = () => steps()[steps().indexOf(step()) - 1];

  return <>
    <a href="#d-panel" class="skip-link">Skip to the choices</a>
    <header class="site-header d-header">
      <div class="shell flex h-full items-center justify-between gap-3">
        <a href="/" aria-label={`${site.businessName} home`}><Logo /></a>
        <Show when={step() !== 'request'}><button type="button" class="button button-quiet d-finish" onClick={() => go('request')}>Request This Design</button></Show>
      </div>
    </header>
    <main id="main" class="d-layout" data-step={step()}>
      <div class="d-stage">
        <Stage design={design()} view={view()} onPick={index => { setActive(index); if (step() !== 'flowers') go('flowers'); }}
          onFail={reason => setNotice(reason === 'browser' ? 'This browser can’t draw the picture. You can still choose everything and send your request.' : 'The picture didn’t load. Check your connection, then choose again.')} />
        <div class="d-view"><Segments name="view" legend="View" hideLegend options={[{ id: 'side', name: 'Side' }, { id: 'top', name: 'Above' }, { id: 'free', name: 'Free' }]} value={view()} onChange={setView} /></div>
        <p class="d-mark" data-view={view()} aria-hidden="true"><img src={watermark} width="400" height="230" alt="" />{address}</p>
        <div class="d-foot">
          <p class="d-size"><b>{type().name}</b> {total(design().parts)} {total(design().parts) === 1 ? 'stem' : 'stems'}, about {widthOf(design())} inches wide</p>
          <p class="d-render">{disclaimer.split('. ')[0]}. <span>{disclaimer.split('. ').slice(1).join('. ')}</span></p>
          <div class="d-tools">
            <button type="button" onClick={undo} disabled={!past().length}><Glyph icon={faRotateLeft} size={16} />Undo</button>
            <button type="button" onClick={() => change({ seed: (design().seed + 1) % 1000 })}><Glyph icon={faShuffle} size={16} />Rearrange</button>
          </div>
        </div>
        <p class="d-notice" role="status" data-visible={notice() ? '' : undefined}>{noticeText()}</p>
      </div>

      <div class="d-panel" id="d-panel" ref={panel} tabindex="-1">
        <h1>Design Your Bouquet</h1>
        <nav class="d-steps" aria-label="Steps">
          <For each={steps()}>{id => <button type="button" aria-current={step() === id ? 'step' : undefined} onClick={() => go(id)}>{stepName(id)}</button>}</For>
        </nav>

        <div class="d-body">
          <Switch>
            <Match when={step() === 'type'}>
              <h2 ref={heading} tabindex="-1">What Are You Making?</h2>
              <Tiles name="type" kind="d-types" legend="To give" options={types.filter(item => item.group === 'gift')} value={design().type} onChange={id => update(withType(design(), id))}
                picture={id => <TypePicture id={id} />} />
              <Tiles name="type" kind="d-types" legend="For a wedding" options={types.filter(item => item.group === 'wedding')} value={design().type} onChange={id => update(withType(design(), id))}
                picture={id => <TypePicture id={id} />} />
              <p class="d-hint">Already have a picture of what you want? <a class="d-link" href="/#request">Send us the photo</a> and we’ll work from that.</p>
              <Segments name="size" legend={type().id === 'grand' ? 'Size, in roses' : 'Size'} options={type().sizes.map((size, index) => ({ id: String(index), name: size.name }))}
                value={String(design().size)} onChange={size => update(settle(balance({ ...design(), size: +size })))} />
            </Match>

            <Match when={step() === 'flowers'}>
              <h2 ref={heading} tabindex="-1">Choose the Flowers</h2>
              <div class="d-group">
                <h3 class="field-label" id="looks-label">Start from a look</h3>
                <ul role="list" class="d-looks" aria-labelledby="looks-label">
                  <For each={looks}>{(item, index) => <Show when={lookFits(design(), index())}><li><button type="button" onClick={() => { setActive(0); update(applyLook(design(), index())); }}>
                    <LookPicture index={index()} />{item.name}
                  </button></li></Show>}</For>
                </ul>
              </div>
              <div class="d-group">
                <label class="field-label" for="d-sign">Or from a star sign</label>
                <select id="d-sign" class="control" onChange={event => { const chosen = signs[+event.currentTarget.value]; if (chosen) { setActive(0); update(dress(design(), chosen.look)); } }}>
                  <option value="" selected={sign() < 0}>Choose a sign</option>
                  <For each={signs}>{(item, index) => <option value={index()} selected={sign() === index()}>{item.name}, {item.dates}</option>}</For>
                </select>
              </div>
              <Segments name="kinds" legend="How many flowers or colors?" options={['One', 'Two', 'Three', 'Four'].map((name, i) => ({ id: String(i + 1), name }))}
                value={String(design().parts.length)} onChange={count => setKinds(+count)} />
              <ul role="list" class="d-parts" aria-label="Your flowers">
                <For each={Array.from({ length: maxParts }, (_, index) => index)}>{index => <Show when={design().parts[index]}>{item => {
                  const flower = () => flowerOf(item());
                  const step = (by: number) => { change({ parts: design().parts.map((other, i) => i === index ? { ...other, stems: other.stems + by } : other) }); };
                  return <li classList={{ active: part() === item() }}>
                    <button type="button" class="d-part" aria-pressed={part() === item()} onClick={() => setActive(index)}>
                      <BloomPicture flower={item().flower} color={item().color} />
                      <span><small>{partNames[index]}</small><b>{colors[item().color].name} {flower().name.toLowerCase()}</b></span>
                    </button>
                    <div class="d-count">
                      <button type="button" aria-label={`Fewer: ${flower().name}`} disabled={item().stems <= 1} onClick={() => step(-1)}><Glyph icon={faMinus} size={14} /></button>
                      <output aria-label={`${flower().name} stems`}>{item().stems}</output>
                      <button type="button" aria-label={`More: ${flower().name}`} disabled={room() <= 0} onClick={() => step(1)}><Glyph icon={faPlus} size={14} /></button>
                    </div>
                  </li>;
                }}</Show>}</For>
              </ul>
              <Swatches name="color" legend="Color" options={flowerOf(part()).colors.map(id => ({ id, name: colors[id].name, tone: colors[id].tones[1] }))} value={part().color} onChange={color => setPart({ color })} />
              <Show when={flowerOf(part()).season}>{season => <p class="d-hint">{flowerOf(part()).plural} are at their best from {season()}. At other times, we’ll suggest the closest match.</p>}</Show>
              <Tiles name="flower" kind="d-flowers" legend={`${partNames[design().parts.indexOf(part())]} flower`} options={flowers} value={part().flower} onChange={setFlower}
                picture={id => <BloomPicture flower={id} color={colorFor(id)} />} />
              <Show when={availablePatterns(design()).length > 1}>
                <Segments name="pattern" legend="How should they be arranged?" options={patterns.filter(item => availablePatterns(design()).includes(item.id))} value={design().pattern} onChange={pattern => change({ pattern })} />
              </Show>
            </Match>

            <Match when={step() === 'greenery'}>
              <h2 ref={heading} tabindex="-1">Greenery and Filler</h2>
              <Tiles name="green" legend="Greenery" options={greens} value={design().green} onChange={green => change({ green })} picture={id => <SprigPicture id={id as Exclude<typeof id, 'none'>} />} />
              <Show when={design().green !== 'none'}><Segments name="green-amount" legend="How much greenery?" options={amounts} value={design().greenAmount} onChange={greenAmount => change({ greenAmount })} /></Show>
              <Tiles name="filler" legend="Small filler flowers" options={fillers} value={design().filler} onChange={filler => change({ filler })} picture={id => <SprigPicture id={id as Exclude<typeof id, 'none'>} />} />
              <Show when={design().filler !== 'none'}><Segments name="filler-amount" legend="How much filler?" options={type().base === 'pin' || type().base === 'wrist' ? amounts : fillerAmounts} value={design().fillerAmount} onChange={fillerAmount => change({ fillerAmount })} /></Show>
            </Match>

            <Match when={step() === 'finish'}>
              <h2 ref={heading} tabindex="-1">{({ paper: 'Paper and Ribbon', box: 'Box and Ribbon' } as Record<string, string>)[type().base] ?? 'The Ribbon'}</h2>
              <Show when={type().base === 'box'}>
                <Tiles name="box" kind="d-few" legend="Box shape" options={boxShapes} value={design().boxShape} onChange={boxShape => change({ boxShape })} picture={id => <BoxPicture id={id} />} />
              </Show>
              <Show when={type().base === 'paper'}>
                <Tiles name="paper" legend="Paper" options={papers} value={design().paper} onChange={paper => change({ paper })} picture={id => <PaperPicture id={id as Exclude<typeof id, 'none'>} />} />
              </Show>
              <Show when={type().base === 'box' || type().base === 'paper' && !['none', 'vase', 'kraft', 'film'].includes(design().paper)}>
                <Swatches name="paper-color" legend={type().base === 'box' ? 'Box color' : 'Paper color'} options={materialOptions} value={design().paperColor} onChange={paperColor => change({ paperColor })} />
              </Show>
              <Show when={type().base === 'paper' && !['none', 'vase'].includes(design().paper)}>
                <Swatches name="liner" legend="Inner layer" options={materialOptions} value={design().liner} onChange={liner => change({ liner })} />
              </Show>
              <Tiles name="ribbon" legend="Ribbon" options={ribbons} value={design().ribbon} onChange={ribbon => change({ ribbon })} picture={id => <RibbonPicture id={id} />} />
              <Show when={design().ribbon !== 'twine'}>
                <Swatches name="ribbon-color" legend="Ribbon color" options={materialOptions} value={design().ribbonColor} onChange={ribbonColor => change({ ribbonColor })} />
              </Show>
              <Show when={design().ribbon !== 'twine' && type().base !== 'pin' && type().base !== 'wrist'}>
                <Tiles name="ribbon-size" kind="d-four" legend="Ribbon size" options={ribbonSizes} value={design().ribbonSize} onChange={ribbonSize => change({ ribbonSize })} picture={id => <RibbonSizePicture id={id} />} />
              </Show>
              <Tiles name="tie" kind="d-few" legend="How it’s tied" options={ties} value={design().tie} onChange={tie => change({ tie })} picture={id => <TiePicture id={id} />} />
            </Match>

            <Match when={step() === 'details'}>
              <h2 ref={heading} tabindex="-1">Add the Personal Details</h2>
              <fieldset class="d-group">
                <legend class="field-label">Extras</legend>
                <div class="d-tiles d-extras">
                  <For each={extras.filter(item => type().extras.includes(item.id) && !alongside.includes(item.id))}>{item => <label class="d-tile d-check">
                    <input type="checkbox" checked={design().extras.includes(item.id)} onChange={event => toggle(item.id, event.currentTarget.checked)} />
                    <span><ExtraPicture id={item.id} /><span><b>{item.name}</b></span><Glyph icon={faCheck} size={13} class="d-tick" /></span>
                  </label>}</For>
                </div>
              </fieldset>
              <Show when={design().extras.includes('butterflies')}>
                <div class="d-row"><span id="butterflies-label" class="field-label">How many butterflies?</span>
                  <div class="d-count" role="group" aria-labelledby="butterflies-label">
                    <button type="button" aria-label="Fewer butterflies" disabled={design().butterflies <= 1} onClick={() => change({ butterflies: design().butterflies - 1 })}><Glyph icon={faMinus} size={14} /></button>
                    <output>{design().butterflies}</output>
                    <button type="button" aria-label="More butterflies" disabled={design().butterflies >= mostButterflies} onClick={() => change({ butterflies: design().butterflies + 1 })}><Glyph icon={faPlus} size={14} /></button>
                  </div>
                </div>
              </Show>
              <Show when={design().extras.includes('glitter')}><Segments name="glitter" legend="Glitter on" options={glitters} value={design().glitter} onChange={glitter => change({ glitter })} /></Show>
              <Show when={design().extras.includes('topper')}><Segments name="topper" legend="What should the topper say?" options={toppers} value={design().topper} onChange={topper => change({ topper })} /></Show>
              <Show when={design().banner || design().note || metalExtras.some(id => design().extras.includes(id))}>
                <Segments name="metal" legend="Gold or silver?" options={metals} value={design().metal} onChange={metal => change({ metal })} />
              </Show>
              <Show when={design().extras.includes('card')}>
                <Words name="note" long label="What should the card say?" value={design().note} limit={writing.note} clean={value => cleanWriting('note', value)} onChange={note => change({ note })}
                  hint="In any language. We print it just as you type it." />
              </Show>
              <Show when={letterRoom()}>
                <Words name="letters" label="Letters or numbers in baby’s breath" value={design().letters} limit={letterRoom()} clean={value => cleanWriting('letters', value, letterRoom())} onChange={letters => change({ letters })}
                  hint={['white', 'cream', 'blush'].includes(design().parts[0].color) ? 'Baby’s breath is white, so letters are easier to read on deeper colors than this one.' : letterRoom() < 4 && type().id === 'grand' ? 'Initials, an age, or a short word. A bigger dome fits more.' : 'Initials, an age, or a short word.'}>
                  {add => <button type="button" class="button button-quiet" aria-label="Add a heart" onClick={() => add('♥')}>♥</button>}
                </Words>
              </Show>
              <Show when={bannerFits(design())}>
                <Words name="banner" label="Printed on a ribbon" value={design().banner} limit={writing.banner} clean={value => cleanWriting('banner', value)} onChange={banner => change({ banner })}
                  hint="A name or a wish. The ribbon lies across the flowers with a small bow." />
              </Show>
              <Show when={alongside.some(id => type().extras.includes(id))}>
                <fieldset class="d-group">
                  <legend class="field-label">Gifts to go with it</legend>
                  <div class="d-segments"><For each={extras.filter(item => alongside.includes(item.id))}>{item => <label class="d-segment">
                    <input type="checkbox" checked={design().extras.includes(item.id)} onChange={event => toggle(item.id, event.currentTarget.checked)} /><span>{item.name}</span>
                  </label>}</For></div>
                  <p class="field-note">These come beside the bouquet, so they aren’t in the picture.</p>
                </fieldset>
              </Show>
            </Match>

            <Match when={step() === 'request'}>
              <h2 ref={heading} tabindex="-1">Request Your Design</h2>
              <dl class="d-recipe"><For each={recipe(design())}>{line => <div><dt>{line.label}</dt><dd>{line.value}</dd></div>}</For></dl>
              <div class="d-share">
                <button type="button" class="button button-quiet" onClick={copyLink}><Glyph icon={faLink} size={15} />Copy Link</button>
                <button type="button" class="button button-quiet" onClick={save}><Glyph icon={faDownload} size={15} />Save Picture</button>
              </div>
              <p class="d-hint">The picture is only a render, so your real bouquet will look a little different. We’ll confirm the stems and the price with you before anything is final.</p>
              <div class="d-form"><RequestForm design={code()} /></div>
            </Match>
          </Switch>
          <details class="d-credits">
            <summary>About the pictures</summary>
            <p>{disclaimer} Some flowers were made from these 3D scans, cropped and recolored. All are shared under <a href="https://creativecommons.org/licenses/by/4.0/" rel="license noopener" target="_blank">CC BY 4.0</a>.</p>
            <ul role="list"><For each={Object.values(scans)}>{({ title, by, id }) => <li><a href={`https://sketchfab.com/3d-models/${id}`} rel="noopener" target="_blank">{title}</a> by {by}</li>}</For></ul>
          </details>
        </div>

        <Show when={step() !== 'request'}><div class="d-next">
          <Show when={lastStep()}>{previous => <button type="button" class="button button-quiet d-back" aria-label={`Back to ${stepName(previous())}`} onClick={() => go(previous())}><Glyph icon={faArrowLeft} size={16} /></button>}</Show>
          <Show when={nextStep()}>{following => <button type="button" class="button button-primary" onClick={() => go(following())}>Next: {stepName(following())}</button>}</Show>
        </div></Show>
      </div>
    </main>
  </>;
}
