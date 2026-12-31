import type { IconDefinition } from '@fortawesome/free-solid-svg-icons';
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons';
import {
  faArrowRight, faCheck, faChevronDown, faCommentDots, faEnvelope, faImage, faPhone, faPlus, faStore, faTruck,
} from '@fortawesome/free-solid-svg-icons';

// Import icons by name only. Everything not listed here is dropped from the build.
const icons = {
  arrow: faArrowRight,
  check: faCheck,
  chevron: faChevronDown,
  delivery: faTruck,
  email: faEnvelope,
  phone: faPhone,
  photo: faImage,
  pickup: faStore,
  plus: faPlus,
  text: faCommentDots,
  whatsapp: faWhatsapp,
} as const;
export type IconName = keyof typeof icons;

export function Icon(props: { name: IconName; size?: number; class?: string }) {
  return <Glyph icon={icons[props.name]} size={props.size} class={props.class} />;
}

/** Draws any imported icon. Pages loaded on demand pass their own, so the home page doesn’t carry them. */
export function Glyph(props: { icon: IconDefinition; size?: number; class?: string }) {
  const [width, height, , , path] = props.icon.icon;
  return <svg class={props.class} aria-hidden="true" width={props.size ?? 18} height={props.size ?? 18}
    viewBox={`0 0 ${width} ${height}`} fill="currentColor"><path d={path as string} /></svg>;
}
