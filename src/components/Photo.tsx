import { photo, type PhotoId } from '../shared/content';

export function photoSources(id: PhotoId) {
  const { width } = photo(id);
  return [480, 960].filter(size => size < width).map(size => `/images/${id}-${size}.webp ${size}w`)
    .concat(`/images/${id}.webp ${width}w`).join(', ');
}

/** Set `sizes` to the rendered width and `priority` only above the fold. */
export function Photo(props: { id: PhotoId; sizes: string; class?: string; priority?: boolean; decorative?: boolean }) {
  return <img class={props.class} src={`/images/${props.id}.webp`} srcset={photoSources(props.id)} sizes={props.sizes}
    alt={props.decorative ? '' : photo(props.id).alt} width={photo(props.id).width} height={photo(props.id).height}
    loading={props.priority ? 'eager' : 'lazy'} fetchpriority={props.priority ? 'high' : undefined}
    decoding={props.priority ? undefined : 'async'} />;
}
