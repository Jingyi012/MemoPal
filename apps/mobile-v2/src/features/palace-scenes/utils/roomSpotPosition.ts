/** Keep the full touch target inside a room image, including edge landmarks. */
export function roomSpotCenter(fraction: number, extent: number, targetSize = 44): number {
  if (extent <= targetSize) return Math.max(0, extent / 2);
  const half = targetSize / 2;
  return Math.max(half, Math.min(extent - half, fraction * extent));
}
