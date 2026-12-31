import type { BoxShapeId, ColorId, Design, ExtraId, FillerId, FlowerId, GreenId, PaperId, RibbonId, RibbonSizeId, TieId } from '../shared/design';

/** Small pictures of every choice, saved by scripts/designer/thumbnails.mjs. The words beside them say what they show. */
const Small = (props: { name: string; width?: number; height?: number }) =>
  <img src={`/designer/${props.name}.webp`} width={props.width ?? 160} height={props.height ?? 160} alt="" loading="lazy" decoding="async" />;

export const BloomPicture = (props: { flower: FlowerId; color: ColorId }) => <Small name={`bloom-${props.flower}-${props.color}`} />;
export const SprigPicture = (props: { id: Exclude<GreenId | FillerId, 'none'> }) => <Small name={`sprig-${props.id}`} />;
export const PaperPicture = (props: { id: Exclude<PaperId, 'none'> }) => <Small name={`paper-${props.id}`} />;
export const RibbonPicture = (props: { id: RibbonId }) => <Small name={`ribbon-${props.id}`} />;
export const TiePicture = (props: { id: TieId }) => <Small name={`tie-${props.id}`} />;
export const RibbonSizePicture = (props: { id: RibbonSizeId }) => <Small name={`width-${props.id}`} />;
export const BoxPicture = (props: { id: BoxShapeId }) => <Small name={`box-${props.id}`} />;
export const ExtraPicture = (props: { id: ExtraId }) => <Small name={`extra-${props.id}`} />;
export const TypePicture = (props: { id: Design['type'] }) => <Small name={`type-${props.id}`} width={200} height={235} />;
export const LookPicture = (props: { index: number }) => <Small name={`look-${props.index}`} width={200} height={235} />;
