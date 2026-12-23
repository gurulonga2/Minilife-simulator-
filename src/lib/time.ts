export const SIMULATED_TIME_OFFSET_KEY = 'simulatedTimeOffset';
export const SIMULATED_TIME_OFFSET_EVENT = 'simulated_time_offset_updated';

export function ensureSimulatedTimeOffsetInitialized(): void {
  try {
    if (localStorage.getItem(SIMULATED_TIME_OFFSET_KEY) === null) {
      localStorage.setItem(SIMULATED_TIME_OFFSET_KEY, '0');
    }
  } catch {
    // ignore storage access issues
  }
}

export function getSimulatedTimeOffset(): number {
  try {
    const raw = localStorage.getItem(SIMULATED_TIME_OFFSET_KEY);
    if (raw === null) {
      localStorage.setItem(SIMULATED_TIME_OFFSET_KEY, '0');
      return 0;
    }
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

export function getSimulatedTime(): number {
  const raw = localStorage.getItem(SIMULATED_TIME_OFFSET_KEY);
  const offset = parseInt(raw || '0', 10);
  return Date.now() + (Number.isFinite(offset) ? offset : 0);
}

export function addSimulatedTimeOffset(deltaMs: number): number {
  if (!Number.isFinite(deltaMs) || deltaMs === 0) {
    return getSimulatedTimeOffset();
  }
  const current = getSimulatedTimeOffset();
  const next = Math.round(current + deltaMs);
  localStorage.setItem(SIMULATED_TIME_OFFSET_KEY, String(next));
  window.dispatchEvent(new CustomEvent(SIMULATED_TIME_OFFSET_EVENT, { detail: { offset: next, deltaMs } }));
  return next;
}
