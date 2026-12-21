// The day Light Life's lamp and app live (day.ts, components/work/Prototype.astro), in minutes.
export const FIRST = 6 * 60;
export const LAST = 23 * 60;
export const START = 8 * 60;

/** "2:30 PM", as the app writes a time. */
export function clock(t: number): string {
  const m = Math.round(t) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
