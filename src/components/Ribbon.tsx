import type { JSX } from 'solid-js';

/** A satin ribbon with one loop, drawn under a few words of a heading. */
export function Underlined(props: { children: JSX.Element }) {
  return <span class="ribbon-underline" data-draw>{props.children}<svg aria-hidden="true" viewBox="0 0 320 34" preserveAspectRatio="none" fill="none">
    <path class="ribbon-line" pathLength="1" d="M4 19c52-13 104 9 160 1 28-4 44-17 34-17-12 0-10 22 14 21 34-1 68-13 104-10" />
  </svg></span>;
}

/** Two rings tied to the ends of one ribbon, as they are at an engagement before an elder cuts it in half. */
export function RingsOnRibbon() {
  return <svg class="rings" data-draw aria-hidden="true" viewBox="0 -3 520 116" fill="none">
    <defs><linearGradient id="ring-gold" gradientUnits="userSpaceOnUse" x1="0" y1="8" x2="0" y2="40">
      <stop offset="0" stop-color="#ffd95e" /><stop offset=".5" stop-color="#f5b81f" /><stop offset="1" stop-color="#e09c0c" />
    </linearGradient></defs>
    <circle cx="64" cy="24" r="14" /><circle cx="456" cy="24" r="14" />
    {/* A round-cut diamond from the side: a flat top, wide shoulders and a point, held by a gold setting. */}
    <path class="rings-setting" d="m451 4.500 2.500 5.500h5l2.500-5.500" />
    <path class="rings-stone" d="M452.500-.500h7l3.500 3.500-7 7.500-7-7.500z" />
    <path class="rings-shade" d="M449 3h4.500l2.500 7.500zM459.500-.500l3.500 3.500h-4.500z" />
    <path class="rings-facets" d="M449 3h14M453.500 3l2.500 7.500 2.500-7.500M453.500 3l2.500-3.500 2.500 3.500" />
    {/* The loose end, the loop around the ring and the knot, on each side of the long rope. */}
    <path class="ribbon-line rings-ribbon tie-left" pathLength="1" d="M64 47c-11 11-7 24-18 34s-26 6-35 24" />
    <path class="ribbon-line rings-ribbon tie-left" pathLength="1" d="M64 47c-6-4-7-16 0-16s7 12 2 16" />
    <path class="ribbon-line rings-ribbon tie-long" pathLength="1" d="M66 47c42 42 116 57 194 57s152-15 194-57" />
    <path class="ribbon-line rings-ribbon tie-right" pathLength="1" d="M456 47c6-4 7-16 0-16s-7 12-2 16" />
    <path class="ribbon-line rings-ribbon tie-right" pathLength="1" d="M456 47c11 11 7 24 18 34s26 6 35 24" />
    {/* This side of each ring goes over the rope and the other goes under it, so the rope wraps around the gold. */}
    <path class="rings-over" d="M64 38A14 14 0 0 0 75 32.700M456 38A14 14 0 0 1 445 32.700" />
    <path class="ribbon-line rings-knot tie-left" pathLength="1" d="m63.500 46.500 3.500 1" />
    <path class="ribbon-line rings-knot tie-right" pathLength="1" d="m453 47.500 3.500-1" />
  </svg>;
}

/** A satin ribbon laid across the whole page. The thin line along it is the light on its edge. */
export function LongRibbon() {
  const path = 'M-20 62C150 6 330 14 520 60s300 50 420 4c60-24 52-62 14-58-42 5-34 70 40 74 170 9 260-74 466-28';
  return <svg class="long-ribbon" data-draw aria-hidden="true" viewBox="0 0 1440 110" preserveAspectRatio="xMidYMid slice" fill="none">
    <path class="ribbon-line" pathLength="1" d={path} /><path class="ribbon-line ribbon-shine" pathLength="1" d={path} />
  </svg>;
}

/** The ribbon tied around the request card. It runs across, then the bow ties itself. */
export function Bow() {
  return <div class="bow" data-draw aria-hidden="true">
    <svg width="132" height="84" viewBox="0 0 132 84">
      <path class="bow-back bow-tails" d="M62 34 36 80l12-4 6 8 18-46zM70 34l26 46-12-4-6 8-18-46z" />
      <g class="bow-loop"><path class="bow-front" d="M66 31C48 10 14-4 6 8c-7 11-6 32 2 40 10 9 42-2 58-17Z" /><path class="bow-back" d="M60 30C44 22 26 16 18 20c-4 5-3 12 0 16 8 3 26 0 42-6Z" /></g>
      <g class="bow-loop"><path class="bow-front" d="M66 31C84 10 118-4 126 8c7 11 6 32-2 40-10 9-42-2-58-17Z" /><path class="bow-back" d="M72 30c16-8 34-14 42-10 4 5 3 12 0 16-8 3-26 0-42-6Z" /></g>
      <rect class="bow-front bow-knot" x="55" y="19" width="22" height="24" rx="6" />
    </svg>
  </div>;
}
