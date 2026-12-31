import { faArrowLeft, faCheck, faDownload, faLink, faMinus, faPlus, faRotateLeft, faShuffle } from '@fortawesome/free-solid-svg-icons';
import { batch, createEffect, createMemo, createSignal, For, Index, Match, on, onCleanup, Show, Switch } from 'solid-js';
import { Glyph } from '../components/Icon';
import { Logo } from '../components/Logo';
import { RequestForm } from '../components/RequestForm';
import { site } from '../shared/content';
import {
  alongside, amounts, applyLook, balance, bannerFits, basketColors, cleanWriting, colors, cords, decode, dress, encode, extras, fillerAmounts, firstDesign, flowerOf, flowers, glitters, hasPaper, lettersFit, lookFits, looks, materials, maxParts,
  metalExtras, mostButterflies, naturalPapers, naturalRibbons, partNames, recipe, settle, signs, total, typeOf, widthOf, withType, writing, type BasketColorId, type ColorId, type Design, type ExtraId, type FlowerId, type MaterialId, type Part,
} from '../shared/design';
import { Segments, Swatches, Tiles, Words } from './controls';
import './designer.css';
import { menu } from './menu';
import { BasketPicture, BloomPicture, BoxFinishPicture, BoxPicture, ExtraPicture, FrillPicture, HandlePicture, LookPicture, PaperPicture, RibbonPicture, RibbonSizePicture, SprigPicture, TiePicture, TypePicture, VaseFinishPicture, VasePicture, WeavePicture, WrapPicture } from './pictures';
import type { View } from './scene/bouquet';
import scans from './scene/scans.json';
import { address, disclaimer, savePicture, watermark } from './scene/studio';
import { Stage } from './Stage';

const materialsIn = (section: 'paperColors' | 'boxColors' | 'ribbonColors') =>
  (Object.keys(materials) as MaterialId[]).filter(id => menu.has(section, id)).map(id => ({ id, name: materials[id].name, tone: materials[id].tones[0] }));
const basketOptions = (Object.keys(basketColors) as BasketColorId[]).filter(id => menu.has('basketColors', id)).map(id => ({ id, name: basketColors[id].name, tone: basketColors[id].tones[0] }));
type Step = 'type' | 'flowers' | 'greenery' | 'finish' | 'details' | 'request';
/** What to add when someone asks for another kind of flower. */
const companions: Pick<Part, 'flower' | 'color'>[] = [
  { flower: 'ranunculus', color: 'cream' }, { flower: 'spray-rose', color: 'blush' }, { flower: 'rose', color: 'white' }, { flower: 'lisianthus', color: 'white' },
];

const typeGroups = ([['gift', 'To give'], ['wedding', 'For a wedding']] as const)
  .map(([group, legend]) => ({ legend, options: menu.types.filter(item => item.group === group) })).filter(({ options }) => options.length);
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
  const opened = decode(shared);
  const start = menu.offered(opened ?? firstDesign);
  const [design, setDesign] = createSignal<Design>(start.design);
  const [past, setPast] = createSignal<Design[]>([]);
  const [step, setStep] = createSignal<Step>('type');
  const [active, setActive] = createSignal(0);
  const [view, setView] = createSignal<View>(savedView());
  createEffect(on(view, keepView, { defer: true }));
  const [notice, setNotice] = createSignal(shared && !opened ? 'That link didn’t open, so here’s a design to start from.'
    : opened && start.missing.length ? `Not available right now, so we picked something close: ${start.missing.join(', ')}.` : '');
  let heading: HTMLHeadingElement | undefined;
  let panel!: HTMLDivElement;

  const type = () => typeOf(design());
  /** Some wedding pieces have nothing to add, so they skip the details. */
  const extrasHere = () => menu.extras.filter(({ id }) => type().extras.includes(id));
  const letterRoom = () => menu.has('writing', 'letters') ? lettersFit(design()) : 0;
  const bannerRoom = () => menu.has('writing', 'banner') && bannerFits(design());
  const steps = (): Step[] => ['type', 'flowers', ...menu.greens.length + menu.fillers.length > 2 ? ['greenery' as const] : [], 'finish', ...extrasHere().length || letterRoom() || bannerRoom() ? ['details' as const] : [], 'request'];
  const code = createMemo(() => encode(design()));
  const part = () => design().parts[Math.min(active(), design().parts.length - 1)];
  const finishName = () => ({ paper: 'Wrap', box: 'Box', basket: 'Basket', vase: 'Vase' } as Record<string, string>)[type().base] ?? 'Ribbon';
  const stepName = (id: Step) => ({ type: 'Type', flowers: 'Flowers', greenery: 'Greens', finish: finishName(), details: 'Details', request: 'Request' })[id];

  // The address always holds the design, so a refresh, bookmark or copied link brings it back.
  createEffect(on(code, value => history.replaceState(null, '', `/design?d=${value}`), { defer: !shared }));

  const update = (wanted: Design) => {
    // A look or another kind of bouquet can bring something that is switched off.
    const next = menu.offered(wanted).design;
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
  const colorFor = (id: FlowerId): ColorId => { const list = menu.colorsOf(flowers.find(item => item.id === id)!); return list.includes(part().color) ? part().color : list[0]; };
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
    setPart({ flower: id, stems, color: colorFor(id) });
  }
  /** Looks and signs are only offered whole. */
  const whole = (next: Design) => !menu.offered(next).missing.length;
  const looksHere = createMemo(() => looks.map((item, index) => ({ ...item, index })).filter(({ index }) => lookFits(design(), index) && whole(applyLook(design(), index))));
  const signsHere = createMemo(() => signs.map((item, index) => ({ ...item, index })).filter(({ look }) => whole(dress(design(), look))));
  /** One stem is one flower. */
  const mostKinds = () => type().id === 'single' ? Math.min(maxParts, type().sizes[design().size].fill) : maxParts;
  /** The star sign this design came from, until something else changes. */
  const sign = () => signs.findIndex(({ look }) => encode(dress(design(), look)) === code());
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
              <For each={typeGroups}>{({ legend, options }) => <Tiles always name="type" kind="d-types" legend={legend} options={options} value={design().type} onChange={id => update(withType(design(), id))}
                picture={id => <TypePicture id={id} />} />}</For>
              <p class="d-hint">Already have a picture of what you want? <a class="d-link" href="/#request">Send us the photo</a> and we’ll work from that.</p>
              <Segments name="size" legend={type().id === 'grand' ? 'Size, in roses' : 'Size'} options={menu.sizesOf(design()).map(({ index, name }) => ({ id: String(index), name }))}
                value={String(design().size)} onChange={size => update(settle(balance({ ...design(), size: +size })))} />
            </Match>

            <Match when={step() === 'flowers'}>
              <h2 ref={heading} tabindex="-1">Choose the Flowers</h2>
              <Show when={looksHere().length}><div class="d-group">
                <h3 class="field-label" id="looks-label">Start from a look</h3>
                <ul role="list" class="d-looks" aria-labelledby="looks-label">
                  <Index each={looksHere()}>{item => <li><button type="button" onClick={() => { setActive(0); update(applyLook(design(), item().index)); }}>
                    <LookPicture index={item().index} />{item().name}
                  </button></li>}</Index>
                </ul>
              </div></Show>
              <Show when={signsHere().length}><div class="d-group">
                <label class="field-label" for="d-sign">Or from a star sign</label>
                <select id="d-sign" class="control" onChange={event => { const chosen = signs[+event.currentTarget.value]; if (chosen) { setActive(0); update(dress(design(), chosen.look)); } }}>
                  <option value="" selected={sign() < 0}>Choose a sign</option>
                  <Index each={signsHere()}>{item => <option value={item().index} selected={sign() === item().index}>{item().name}, {item().dates}</option>}</Index>
                </select>
              </div></Show>
              <Segments name="kinds" legend="How many flowers or colors?" options={['One', 'Two', 'Three', 'Four'].slice(0, mostKinds()).map((name, i) => ({ id: String(i + 1), name }))}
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
              <Swatches name="color" legend="Color" options={menu.colorsOf(flowerOf(part())).map(id => ({ id, name: colors[id].name, tone: colors[id].tones[1] }))} value={part().color} onChange={color => setPart({ color })} />
              <Show when={flowerOf(part()).season}>{season => <p class="d-hint">{flowerOf(part()).plural} are at their best from {season()}. At other times, we’ll suggest the closest match.</p>}</Show>
              <Tiles name="flower" kind="d-flowers" legend={`${partNames[design().parts.indexOf(part())]} flower`} options={menu.flowers} value={part().flower} onChange={setFlower}
                picture={id => <BloomPicture flower={id} color={colorFor(id)} />} />
              <Segments name="pattern" legend="How should they be arranged?" options={menu.patternsFor(design())} value={design().pattern} onChange={pattern => change({ pattern })} />
            </Match>

            <Match when={step() === 'greenery'}>
              <h2 ref={heading} tabindex="-1">Greenery and Filler</h2>
              <Tiles name="green" legend="Greenery" options={menu.greens} value={design().green} onChange={green => change({ green })} picture={id => <SprigPicture id={id as Exclude<typeof id, 'none'>} />} />
              <Show when={design().green !== 'none'}><Segments name="green-amount" legend="How much greenery?" options={amounts} value={design().greenAmount} onChange={greenAmount => change({ greenAmount })} /></Show>
              <Tiles name="filler" legend="Small filler flowers" options={menu.fillers} value={design().filler} onChange={filler => change({ filler })} picture={id => <SprigPicture id={id as Exclude<typeof id, 'none'>} />} />
              <Show when={design().filler !== 'none'}><Segments name="filler-amount" legend="How much filler?" options={type().base === 'pin' || type().base === 'wrist' ? amounts : fillerAmounts} value={design().fillerAmount} onChange={fillerAmount => change({ fillerAmount })} /></Show>
            </Match>

            <Match when={step() === 'finish'}>
              <h2 ref={heading} tabindex="-1">{({ paper: 'Paper and Ribbon', box: 'Box and Ribbon', basket: 'Basket and Ribbon', vase: 'Vase and Ribbon' } as Record<string, string>)[type().base] ?? 'The Ribbon'}</h2>
              <Show when={type().base === 'box'}>
                <Tiles name="box" kind="d-few" legend="Box shape" options={menu.boxShapes} value={design().boxShape} onChange={boxShape => change({ boxShape })} picture={id => <BoxPicture id={id} />} />
                <Tiles name="box-finish" kind="d-few" legend="Made of" options={menu.boxFinishesFor(design())} value={design().boxFinish} onChange={boxFinish => change({ boxFinish })} picture={id => <BoxFinishPicture id={id} />} />
              </Show>
              <Show when={type().base === 'vase'}>
                <Tiles name="vase" kind="d-few" legend="Vase shape" options={menu.vaseShapes} value={design().vaseShape} onChange={vaseShape => change({ vaseShape })} picture={id => <VasePicture id={id} />} />
                <Tiles name="vase-finish" kind="d-four" legend="Vase color" options={menu.vaseFinishesFor(design())} value={design().vaseFinish} onChange={vaseFinish => change({ vaseFinish })} picture={id => <VaseFinishPicture id={id} />} />
              </Show>
              <Show when={type().base === 'basket'}>
                <Tiles name="basket" kind="d-four" legend="Basket shape" options={menu.basketShapes} value={design().basketShape} onChange={basketShape => change({ basketShape })} picture={id => <BasketPicture id={id} />} />
                <Tiles name="weave" kind="d-few" legend="Weave" options={menu.weaves} value={design().weave} onChange={weave => change({ weave })} picture={id => <WeavePicture id={id} />} />
                <Swatches name="basket-color" legend="Basket color" options={basketOptions} value={design().basketColor} onChange={basketColor => change({ basketColor })} />
                <Tiles name="handle" kind="d-few" legend="Handle" options={menu.handles} value={design().handle} onChange={handle => change({ handle })} picture={id => <HandlePicture id={id as Exclude<typeof id, 'none'>} />} />
                <Segments name="lining" legend="Inside the basket" options={menu.linings} value={design().lining} onChange={lining => change({ lining })} />
                <Show when={design().lining === 'tissue'}><Swatches name="tissue-color" legend="Tissue color" options={materialsIn('paperColors')} value={design().liner} onChange={liner => change({ liner })} /></Show>
              </Show>
              <Show when={type().base === 'paper'}>
                <Show when={hasPaper(design())}>
                  <Tiles name="wrap" kind="d-few" legend="How it’s wrapped" options={menu.wrapShapesFor(design())} value={design().wrapShape} onChange={wrapShape => change({ wrapShape })} picture={id => <WrapPicture id={id} />} />
                </Show>
                <Tiles name="paper" legend="Paper" options={menu.papers} value={design().paper} onChange={paper => change({ paper })} picture={id => <PaperPicture id={id as Exclude<typeof id, 'none'>} />} />
              </Show>
              <Show when={type().base === 'box' ? design().boxFinish !== 'wood' : hasPaper(design()) && !naturalPapers.includes(design().paper)}>
                <Swatches name="paper-color" legend={type().base === 'box' ? 'Box color' : 'Paper color'} options={materialsIn(type().base === 'box' ? 'boxColors' : 'paperColors')} value={design().paperColor} onChange={paperColor => change({ paperColor })} />
              </Show>
              <Show when={hasPaper(design())}>
                <Swatches name="liner" legend={design().paper === 'two-tone' ? 'Back of the paper and inner layer' : 'Inner layer'} options={materialsIn('paperColors')} value={design().liner} onChange={liner => change({ liner })} />
                <Show when={type().id !== 'single'}>
                  <Tiles name="frill" kind="d-few" legend="A soft edge around the flowers" options={menu.frills} value={design().frill} onChange={frill => change({ frill })} picture={id => <FrillPicture id={id as Exclude<typeof id, 'none'>} />} />
                </Show>
              </Show>
              <Tiles name="ribbon" legend="Ribbon" options={menu.ribbons} value={design().ribbon} onChange={ribbon => change({ ribbon })} picture={id => <RibbonPicture id={id} />} />
              <Show when={!naturalRibbons.includes(design().ribbon)}>
                <Swatches name="ribbon-color" legend="Ribbon color" options={materialsIn('ribbonColors')} value={design().ribbonColor} onChange={ribbonColor => change({ ribbonColor })} />
              </Show>
              <Show when={!cords.includes(design().ribbon) && type().base !== 'pin' && type().base !== 'wrist'}>
                <Tiles name="ribbon-size" kind="d-four" legend="Ribbon size" options={menu.ribbonSizes} value={design().ribbonSize} onChange={ribbonSize => change({ ribbonSize })} picture={id => <RibbonSizePicture id={id} />} />
              </Show>
              <Tiles name="tie" kind="d-four" legend="How it’s tied" options={menu.ties} value={design().tie} onChange={tie => change({ tie })} picture={id => <TiePicture id={id} />} />
              <Show when={type().base === 'basket' && design().handle === 'tall'}>
                <Segments name="bow-spot" legend="Where should the ribbon go?" options={menu.bowSpots} value={design().bowSpot} onChange={bowSpot => change({ bowSpot })} />
              </Show>
            </Match>

            <Match when={step() === 'details'}>
              <h2 ref={heading} tabindex="-1">Add the Personal Details</h2>
              <Show when={extrasHere().some(({ id }) => !alongside.includes(id))}><fieldset class="d-group">
                <legend class="field-label">Extras</legend>
                <div class="d-tiles d-extras">
                  <For each={extrasHere().filter(item => !alongside.includes(item.id))}>{item => <label class="d-tile d-check">
                    <input type="checkbox" checked={design().extras.includes(item.id)} onChange={event => toggle(item.id, event.currentTarget.checked)} />
                    <span><ExtraPicture id={item.id} /><span><b>{item.name}</b></span><Glyph icon={faCheck} size={13} class="d-tick" /></span>
                  </label>}</For>
                </div>
              </fieldset></Show>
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
              <Show when={design().extras.includes('topper')}><Segments name="topper" legend="What should the topper say?" options={menu.toppers} value={design().topper} onChange={topper => change({ topper })} /></Show>
              <Show when={design().banner || design().note || metalExtras.some(id => design().extras.includes(id))}>
                <Segments name="metal" legend="Gold or silver?" options={menu.metals} value={design().metal} onChange={metal => change({ metal })} />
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
              <Show when={bannerRoom()}>
                <Words name="banner" label="Printed on a ribbon" value={design().banner} limit={writing.banner} clean={value => cleanWriting('banner', value)} onChange={banner => change({ banner })}
                  hint="A name or a wish. The ribbon lies across the flowers with a small bow." />
              </Show>
              <Show when={extrasHere().some(({ id }) => alongside.includes(id))}>
                <fieldset class="d-group">
                  <legend class="field-label">Gifts to go with it</legend>
                  <div class="d-segments"><For each={extrasHere().filter(item => alongside.includes(item.id))}>{item => <label class="d-segment">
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
