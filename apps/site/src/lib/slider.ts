/** Pure keyboard/position model of the <before-after> slider (tested without a DOM). */
export function clampPosition(v: number): number {
  if (!Number.isFinite(v)) return 50;
  return Math.min(100, Math.max(0, Math.round(v)));
}

export function nextPosition(current: number, key: string): number | null {
  const steps: Record<string, number> = {
    ArrowLeft: -5,
    ArrowDown: -5,
    ArrowRight: 5,
    ArrowUp: 5,
    PageDown: -25,
    PageUp: 25,
  };
  if (key === 'Home') return 0;
  if (key === 'End') return 100;
  const step = steps[key];
  return step === undefined ? null : clampPosition(current + step);
}
