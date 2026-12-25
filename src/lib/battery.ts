import { useState, useEffect } from 'react';
import {
  type DeviceModel,
  readDeviceModel,
  readAndroidBatteryMah,
  DEVICE_MODEL_UPDATED_EVENT,
  DEVICE_MODEL_STORAGE_KEY,
  ANDROID_SPECS_UPDATED_EVENT,
  ANDROID_BATTERY_MAH_KEY,
} from './hardware';

export interface BatteryState {
  batteryLevel: number;
  isCharging: boolean;
  lowPowerMode: boolean;
  chargerCableColor: string;
  showBatteryPercent: boolean;
}

export interface DeviceBatterySpec {
  capacityMah: number;
  capacityLabel: string;
  normalDrainMinutes: number;
  saverDrainMinutes: number;
  normalDrainMs: number;
  saverDrainMs: number;
}

export function buildAndroidBatterySpec(mah: number = readAndroidBatteryMah()): DeviceBatterySpec {
  const safeMah = Number.isFinite(mah) && mah >= 1000 ? Math.round(mah) : 5000;
  const normalDrainMinutes = Math.max(3, Math.round(safeMah / 1000));
  const saverDrainMinutes = normalDrainMinutes + 1;
  return {
    capacityMah: safeMah,
    capacityLabel: `${safeMah.toLocaleString()} mAh`,
    normalDrainMinutes,
    saverDrainMinutes,
    normalDrainMs: normalDrainMinutes * 60_000,
    saverDrainMs: saverDrainMinutes * 60_000,
  };
}

export const DEVICE_BATTERY_SPECS: Record<DeviceModel, DeviceBatterySpec> = {
  iPhone12Pro: {
    capacityMah: 2815,
    capacityLabel: '2,815 mAh',
    normalDrainMinutes: 3,
    saverDrainMinutes: 4,
    normalDrainMs: 3 * 60_000,
    saverDrainMs: 4 * 60_000,
  },
  iPhone13Pro: {
    capacityMah: 3095,
    capacityLabel: '3,095 mAh',
    normalDrainMinutes: 3,
    saverDrainMinutes: 4,
    normalDrainMs: 3 * 60_000,
    saverDrainMs: 4 * 60_000,
  },
  iPhone16: {
    capacityMah: 3561,
    capacityLabel: '3,561 mAh',
    normalDrainMinutes: 3,
    saverDrainMinutes: 4,
    normalDrainMs: 3 * 60_000,
    saverDrainMs: 4 * 60_000,
  },
  iPhone16Plus: {
    capacityMah: 4674,
    capacityLabel: '4,674 mAh',
    normalDrainMinutes: 3,
    saverDrainMinutes: 4,
    normalDrainMs: 3 * 60_000,
    saverDrainMs: 4 * 60_000,
  },
  iPhone16Pro: {
    capacityMah: 3582,
    capacityLabel: '3,582 mAh',
    normalDrainMinutes: 4,
    saverDrainMinutes: 5,
    normalDrainMs: 4 * 60_000,
    saverDrainMs: 5 * 60_000,
  },
  iPhone17Air: {
    capacityMah: 3149,
    capacityLabel: '3,149 mAh',
    normalDrainMinutes: 5,
    saverDrainMinutes: 6,
    normalDrainMs: 5 * 60_000,
    saverDrainMs: 6 * 60_000,
  },
  iPhone17Pro: {
    capacityMah: 4252,
    capacityLabel: '4,252 mAh',
    normalDrainMinutes: 6,
    saverDrainMinutes: 7,
    normalDrainMs: 6 * 60_000,
    saverDrainMs: 7 * 60_000,
  },
  iPhone18Pro: {
    capacityMah: 5200,
    capacityLabel: '5,200 mAh',
    normalDrainMinutes: 7,
    saverDrainMinutes: 8,
    normalDrainMs: 7 * 60_000,
    saverDrainMs: 8 * 60_000,
  },
  samsungZFold8: {
    capacityMah: 4800,
    capacityLabel: '4,800 mAh',
    normalDrainMinutes: 5,
    saverDrainMinutes: 6,
    normalDrainMs: 5 * 60_000,
    saverDrainMs: 6 * 60_000,
  },
  standard: {
    capacityMah: 3561,
    capacityLabel: '3,561 mAh',
    normalDrainMinutes: 3,
    saverDrainMinutes: 4,
    normalDrainMs: 3 * 60_000,
    saverDrainMs: 4 * 60_000,
  },
  android: buildAndroidBatterySpec(5000),
};

export function getBatterySpecsForModel(model: DeviceModel = readDeviceModel()): DeviceBatterySpec {
  if (model === 'android') {
    return buildAndroidBatterySpec(readAndroidBatteryMah());
  }
  return DEVICE_BATTERY_SPECS[model] || DEVICE_BATTERY_SPECS.iPhone17Pro;
}

const BATTERY_LEVEL_KEY = 'batteryLevel';
const IS_CHARGING_KEY = 'isCharging';
const LOW_POWER_MODE_KEY = 'lowPowerMode';
const CABLE_COLOR_KEY = 'chargerCableColor';
const SHOW_BATTERY_PERCENT_KEY = 'showBatteryPercent';

export const DEFAULT_CABLE_COLOR = '#F4F4F5';
export const DRAIN_INTERVAL_MS = DEVICE_BATTERY_SPECS.iPhone17Pro.normalDrainMs;
export const LPM_DRAIN_INTERVAL_MS = DEVICE_BATTERY_SPECS.iPhone17Pro.saverDrainMs;
export const CHARGE_INTERVAL_MS = 30_000; // 30 seconds per +1%

export const BATTERY_UPDATED_EVENT = 'ios_battery_updated';
export const CHARGING_STARTED_EVENT = 'ios_charging_started';

export const CABLE_COLOR_PRESETS = [
  { name: 'Silver White', hex: '#F4F4F5' },
  { name: 'Midnight Black', hex: '#27272A' },
  { name: 'Sky Blue', hex: '#38BDF8' },
  { name: 'Mint Green', hex: '#34D399' },
  { name: 'Coral Rose', hex: '#FB7185' },
  { name: 'Warm Gold', hex: '#FBBF24' },
];

export function readBatteryState(): BatteryState {
  const rawLevel = localStorage.getItem(BATTERY_LEVEL_KEY);
  let batteryLevel = 100;
  if (rawLevel !== null) {
    const parsed = parseInt(rawLevel, 10);
    if (!Number.isNaN(parsed)) {
      batteryLevel = Math.max(0, Math.min(100, parsed));
    }
  } else {
    localStorage.setItem(BATTERY_LEVEL_KEY, '100');
  }

  const rawCharging = localStorage.getItem(IS_CHARGING_KEY);
  let isCharging = false;
  if (rawCharging !== null) {
    isCharging = rawCharging === 'true';
  } else {
    localStorage.setItem(IS_CHARGING_KEY, 'false');
  }

  const rawLpm = localStorage.getItem(LOW_POWER_MODE_KEY);
  let lowPowerMode = false;
  if (rawLpm !== null) {
    lowPowerMode = rawLpm === 'true';
  } else {
    localStorage.setItem(LOW_POWER_MODE_KEY, 'false');
  }

  const rawColor = localStorage.getItem(CABLE_COLOR_KEY);
  const chargerCableColor = rawColor || DEFAULT_CABLE_COLOR;
  if (!rawColor) {
    localStorage.setItem(CABLE_COLOR_KEY, DEFAULT_CABLE_COLOR);
  }

  const rawShowPct = localStorage.getItem(SHOW_BATTERY_PERCENT_KEY);
  const activeModel = readDeviceModel();
  const isAndroidModel = activeModel === 'android' || activeModel === 'samsungZFold8';
  // Default for iOS devices is NOT showing battery percentage; Android shows it by default
  const showBatteryPercent =
    rawShowPct !== null ? rawShowPct === 'true' : isAndroidModel;

  return {
    batteryLevel,
    isCharging,
    lowPowerMode,
    chargerCableColor,
    showBatteryPercent,
  };
}

function broadcastBatteryState(state: BatteryState) {
  window.dispatchEvent(new CustomEvent<BatteryState>(BATTERY_UPDATED_EVENT, { detail: state }));
}

// Track elapsed time for consolidated background scheduler (no redundant setInterval needed)
let lastBatteryTickWallMs = Date.now();
let lastBatteryMode: 'charge' | 'drain' | 'drain-lpm' | null = null;
let lastBatteryModel: DeviceModel | null = null;

/**
 * Driven by the single consolidated OS background scheduler (`src/lib/scheduler.ts`).
 * Only writes to `localStorage` when the battery level actually changes.
 */
export function tickBatteryLifecycle(nowWallMs: number = Date.now()): void {
  const state = readBatteryState();
  const activeModel = readDeviceModel();
  const modelSpecs = getBatterySpecsForModel(activeModel);
  const mode: 'charge' | 'drain' | 'drain-lpm' = state.isCharging
    ? 'charge'
    : state.lowPowerMode
      ? 'drain-lpm'
      : 'drain';

  if (lastBatteryMode !== mode || lastBatteryModel !== activeModel) {
    lastBatteryMode = mode;
    lastBatteryModel = activeModel;
    lastBatteryTickWallMs = nowWallMs;
    return;
  }

  const intervalMs =
    mode === 'charge'
      ? CHARGE_INTERVAL_MS
      : mode === 'drain-lpm'
        ? modelSpecs.saverDrainMs
        : modelSpecs.normalDrainMs;

  const elapsed = nowWallMs - lastBatteryTickWallMs;
  if (elapsed < intervalMs) return;

  const steps = Math.floor(elapsed / intervalMs);
  lastBatteryTickWallMs += steps * intervalMs;

  if (state.isCharging) {
    if (state.batteryLevel < 100) {
      const nextLevel = Math.min(100, state.batteryLevel + steps);
      if (nextLevel !== state.batteryLevel) {
        localStorage.setItem(BATTERY_LEVEL_KEY, String(nextLevel));
        broadcastBatteryState({ ...state, batteryLevel: nextLevel });
      }
    }
  } else if (state.batteryLevel > 0) {
    const nextLevel = Math.max(0, state.batteryLevel - steps);
    if (nextLevel !== state.batteryLevel) {
      localStorage.setItem(BATTERY_LEVEL_KEY, String(nextLevel));
      broadcastBatteryState({ ...state, batteryLevel: nextLevel });
    }
  }
}

export function startGlobalBatteryLifecycle(): () => void {
  readBatteryState();
  const intervalId = setInterval(() => {
    tickBatteryLifecycle(Date.now());
  }, 5000);
  return () => {
    clearInterval(intervalId);
  };
}

export function setChargingState(isCharging: boolean): BatteryState {
  const current = readBatteryState();
  if (current.isCharging !== isCharging) {
    localStorage.setItem(IS_CHARGING_KEY, String(isCharging));
  }
  const next: BatteryState = { ...current, isCharging };
  lastBatteryMode = isCharging ? 'charge' : next.lowPowerMode ? 'drain-lpm' : 'drain';
  lastBatteryTickWallMs = Date.now();
  broadcastBatteryState(next);

  if (isCharging) {
    window.dispatchEvent(new CustomEvent<BatteryState>(CHARGING_STARTED_EVENT, { detail: next }));
  }

  return next;
}

export function setLowPowerMode(lowPowerMode: boolean): BatteryState {
  const current = readBatteryState();
  if (current.lowPowerMode !== lowPowerMode) {
    localStorage.setItem(LOW_POWER_MODE_KEY, String(lowPowerMode));
  }
  const next: BatteryState = { ...current, lowPowerMode };
  lastBatteryMode = next.isCharging ? 'charge' : lowPowerMode ? 'drain-lpm' : 'drain';
  lastBatteryTickWallMs = Date.now();
  broadcastBatteryState(next);

  return next;
}

export function setChargerCableColor(color: string): BatteryState {
  const current = readBatteryState();
  if (current.chargerCableColor !== color) {
    localStorage.setItem(CABLE_COLOR_KEY, color);
  }
  const next: BatteryState = { ...current, chargerCableColor: color };
  broadcastBatteryState(next);
  return next;
}

export function setShowBatteryPercent(showBatteryPercent: boolean): BatteryState {
  const current = readBatteryState();
  try {
    localStorage.setItem(SHOW_BATTERY_PERCENT_KEY, String(showBatteryPercent));
  } catch {
    // ignore
  }
  const next: BatteryState = { ...current, showBatteryPercent };
  broadcastBatteryState(next);
  return next;
}

export function useBatteryState() {
  const [battery, setBattery] = useState<BatteryState>(readBatteryState);

  useEffect(() => {
    const sync = (e?: Event) => {
      const ce = e as CustomEvent<BatteryState> | undefined;
      if (ce?.detail && typeof ce.detail.batteryLevel === 'number') {
        setBattery(ce.detail);
      } else {
        setBattery(readBatteryState());
      }
    };

    window.addEventListener(BATTERY_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BATTERY_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return {
    battery,
    setChargingState,
    setLowPowerMode,
    setChargerCableColor,
    setShowBatteryPercent,
  };
}

export function useDeviceBatterySpecs(): DeviceBatterySpec {
  const [specs, setSpecs] = useState<DeviceBatterySpec>(() => getBatterySpecsForModel());

  useEffect(() => {
    const sync = () => setSpecs(getBatterySpecsForModel());
    const handleStorage = (e: StorageEvent) => {
      if (e.key === DEVICE_MODEL_STORAGE_KEY || e.key === ANDROID_BATTERY_MAH_KEY || e.key === null) sync();
    };
    window.addEventListener(DEVICE_MODEL_UPDATED_EVENT, sync);
    window.addEventListener(ANDROID_SPECS_UPDATED_EVENT, sync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(DEVICE_MODEL_UPDATED_EVENT, sync);
      window.removeEventListener(ANDROID_SPECS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return specs;
}
