/** Zero means confirmed. Remaining positions are one-based. */
export function waitlistPosition(index: number, capacity: number) {
  return Math.max(0, index + 1 - capacity);
}
