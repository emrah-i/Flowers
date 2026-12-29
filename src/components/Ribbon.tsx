/** Two rings joined by a ribbon, as they are at an engagement before an elder cuts it. */
export function RingsOnRibbon() {
  return <svg class="rings" aria-hidden="true" viewBox="0 0 520 96" fill="none">
    <path class="rings-ribbon" d="M2 30c60-26 104 14 150 22 34 6 52-2 66-12M302 40c14 10 32 18 66 12 46-8 90-48 150-22" />
    <path class="rings-ribbon" d="M226 44c10 22 24 30 34 30s24-8 34-30" />
    <circle cx="222" cy="50" r="17" /><circle cx="298" cy="50" r="17" />
    <path class="rings-stone" d="m298 20 9 7-9 9-9-9z" />
  </svg>;
}

/** The ribbon tied around the request card. */
export function Bow() {
  return <div class="bow" aria-hidden="true">
    <svg width="132" height="84" viewBox="0 0 132 84">
      <path class="bow-back" d="M62 34 36 80l12-4 6 8 18-46zM70 34l26 46-12-4-6 8-18-46z" />
      <path class="bow-front" d="M66 31C48 10 14-4 6 8c-7 11-6 32 2 40 10 9 42-2 58-17ZM66 31C84 10 118-4 126 8c7 11 6 32-2 40-10 9-42-2-58-17Z" />
      <path class="bow-back" d="M60 30C44 22 26 16 18 20c-4 5-3 12 0 16 8 3 26 0 42-6ZM72 30c16-8 34-14 42-10 4 5 3 12 0 16-8 3-26 0-42-6Z" />
      <rect class="bow-front" x="55" y="19" width="22" height="24" rx="6" />
    </svg>
  </div>;
}
