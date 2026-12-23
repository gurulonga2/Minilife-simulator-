import { useState, useEffect } from 'react';

export interface ConnectivityState {
  airplaneMode: boolean;
  wifi: boolean;
  bluetooth: boolean;
  cellular: boolean;
}

const STORAGE_KEYS = {
  airplaneMode: 'cc_airplane',
  wifi: 'cc_wifi',
  bluetooth: 'cc_bluetooth',
  cellular: 'cc_cellular',
} as const;

export const CONNECTIVITY_EVENT = 'cc_connectivity_change';

export function readConnectivityState(): ConnectivityState {
  return {
    airplaneMode: localStorage.getItem(STORAGE_KEYS.airplaneMode) === 'true',
    wifi: localStorage.getItem(STORAGE_KEYS.wifi) !== 'false',
    bluetooth: localStorage.getItem(STORAGE_KEYS.bluetooth) !== 'false',
    cellular: localStorage.getItem(STORAGE_KEYS.cellular) !== 'false',
  };
}

export function writeConnectivityState(next: ConnectivityState): ConnectivityState {
  localStorage.setItem(STORAGE_KEYS.airplaneMode, String(next.airplaneMode));
  localStorage.setItem(STORAGE_KEYS.wifi, String(next.wifi));
  localStorage.setItem(STORAGE_KEYS.bluetooth, String(next.bluetooth));
  localStorage.setItem(STORAGE_KEYS.cellular, String(next.cellular));

  window.dispatchEvent(new CustomEvent<ConnectivityState>(CONNECTIVITY_EVENT, { detail: next }));
  return next;
}

export function toggleConnectivityKey(
  key: keyof ConnectivityState,
  explicitValue?: boolean
): ConnectivityState {
  const current = readConnectivityState();
  const targetVal = typeof explicitValue === 'boolean' ? explicitValue : !current[key];
  let next: ConnectivityState = { ...current };

  if (key === 'airplaneMode') {
    if (targetVal) {
      next = {
        airplaneMode: true,
        wifi: false,
        bluetooth: false,
        cellular: false,
      };
      localStorage.setItem('vpn_connected', 'false');
      localStorage.removeItem('activeVPN');
      window.dispatchEvent(new CustomEvent('vpn_status_changed'));
    } else {
      next.airplaneMode = false;
      next.cellular = true;
    }
  } else if (key === 'cellular') {
    next.cellular = targetVal;
    if (targetVal && current.airplaneMode) {
      next.airplaneMode = false;
    }
  } else if (key === 'wifi') {
    next.wifi = targetVal;
  } else if (key === 'bluetooth') {
    next.bluetooth = targetVal;
  }

  return writeConnectivityState(next);
}

export function useConnectivityState() {
  const [state, setState] = useState<ConnectivityState>(readConnectivityState);

  useEffect(() => {
    const sync = (e?: Event) => {
      const ce = e as CustomEvent<ConnectivityState> | undefined;
      if (ce?.detail && typeof ce.detail.wifi === 'boolean') {
        setState(ce.detail);
      } else {
        setState(readConnectivityState());
      }
    };

    window.addEventListener(CONNECTIVITY_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CONNECTIVITY_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const toggle = (key: keyof ConnectivityState, explicitValue?: boolean) => {
    const next = toggleConnectivityKey(key, explicitValue);
    setState(next);
    return next;
  };

  return {
    connectivity: state,
    toggleConnectivity: toggle,
  };
}
