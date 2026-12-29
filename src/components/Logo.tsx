import { site } from '../shared/content';

/** Placeholder mark: a pointed tulip. Replace this component (and favicon.svg) with the final logo. */
export function Logo() {
  return <span class="inline-flex items-center gap-2.5">
    <svg aria-hidden="true" width="30" height="36" viewBox="0 0 30 36" fill="none">
      <path d="M15 21V35M15 33c-1.5-5-5-7.5-9.500-8 .5 5 4 8 9.500 8Zm0-1.500c1.500-4 4.500-6.500 9-7-.5 4.500-3.500 7-9 7Z" stroke="var(--color-leaf)" stroke-width="1.600" stroke-linejoin="round" />
      <path d="M4 4c-2.500 9 1 16 11 17.500C10 16.500 9 9.500 4 4Zm22 0c2.500 9-1 16-11 17.500C20 16.500 21 9.500 26 4Z" fill="var(--color-ribbon)" />
      <path d="M15 1c5.500 7 5.500 14.500 0 20.500C9.500 15.500 9.500 8 15 1Z" fill="var(--color-merlot)" />
    </svg>
    <span class="font-display translate-y-0.5 whitespace-nowrap text-[clamp(1.125rem,8vw-0.5rem,1.75rem)] leading-none text-merlot">{site.businessName}</span>
  </span>;
}
