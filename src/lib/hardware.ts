import { useState, useEffect, useCallback } from 'react';
import { INITIAL_APPS, DOCK_APPS } from '../data';
import { AppStoreItem } from '../types';

export type DeviceModel =
  | 'standard'
  | 'iPhone12Pro'
  | 'iPhone13Pro'
  | 'iPhone16'
  | 'iPhone16Plus'
  | 'iPhone16Pro'
  | 'iPhone17Pro'
  | 'iPhone17Air'
  | 'iPhone18Pro'
  | 'samsungZFold8'
  | 'android';

export type ShopitDeviceModelLabel =
  | 'iPhone 12 Pro'
  | 'iPhone 13 Pro'
  | 'iPhone 16 Pro'
  | 'iPhone 16 Plus'
  | 'iPhone 16'
  | 'iPhone 17 Pro'
  | 'iPhone 17 Air'
  | 'iPhone 18 Pro'
  | 'Samsung Z Fold 8'
  | 'Android';

export type AndroidCameraType =
  | 'cam1'
  | 'cam2'
  | 'cam3'
  | 'cam4'
  | 'cam5'
  | 'cam6'
  | 'cam7'
  | 'cam8'
  | 'cam9';

export type AndroidInterfaceType = 'waterdrop' | 'punchhole';

export const ANDROID_CAMERA_OPTIONS: Array<{
  id: AndroidCameraType;
  label: string;
  subtitle: string;
}> = [
  { id: 'cam1', label: 'Camera Type 1', subtitle: 'Triple Vertical Island + Flash' },
  { id: 'cam2', label: 'Camera Type 2', subtitle: 'Dual Vertical Island + Flash' },
  { id: 'cam3', label: 'Camera Type 3', subtitle: 'Squircle Dual Lenses + Flash' },
  { id: 'cam4', label: 'Camera Type 4', subtitle: 'Twin Ring Trio + Flash' },
  { id: 'cam5', label: 'Camera Type 5', subtitle: 'Squircle Dual + Fingerprint' },
  { id: 'cam6', label: 'Camera Type 6', subtitle: 'Triple Strip + Flash + Fingerprint' },
  { id: 'cam7', label: 'Camera Type 7', subtitle: 'Dual Rounded-Square + Flash' },
  { id: 'cam8', label: 'Camera Type 8', subtitle: 'Centered Halo Circle Module' },
  { id: 'cam9', label: 'Camera Type 9', subtitle: 'Spark Squircle + Accent Ring' },
];

export const ANDROID_INTERFACE_OPTIONS: Array<{
  id: AndroidInterfaceType;
  label: string;
  subtitle: string;
}> = [
  { id: 'waterdrop', label: 'Interface 1', subtitle: 'Waterdrop V-Notch · Big Bezels' },
  { id: 'punchhole', label: 'Interface 2', subtitle: 'Center Punch-Hole · Big Bezels' },
];

export const ANDROID_BATTERY_OPTIONS: number[] = [
  3500, 4000, 4500, 5000, 5500, 6000, 6200, 6500, 6700, 7000, 7500, 8000, 10000,
];

export type PhoneChassisColor =
  | 'orange'
  | 'skyblue'
  | 'silver'
  | 'lightgold'
  | 'cloudwhite'
  | 'spaceblack'
  | 'deserttitanium'
  | 'naturaltitanium'
  | 'whitetitanium'
  | 'blacktitanium'
  | 'ultramarine'
  | 'teal'
  | 'pink'
  | 'white'
  | 'black'
  | 'blue'
  | 'steel'
  | 'darkred'
  | 'navyblue'
  | 'ash'
  | 'glacier'
  | 'burgundy'
  | 'lavender'
  | 'graphite'
  | 'cream'
  | 'pistachio'
  | 'gold'
  | 'pacificblue'
  | 'sierrablue'
  | 'alpinegreen';

export type DeviceStorageCapacity = '32GB' | '64GB' | '128GB' | '256GB' | '512GB' | '1TB' | '2TB';

export const DEVICE_STORAGE_OPTIONS: DeviceStorageCapacity[] = ['256GB', '512GB', '1TB'];
export const IPHONE_12_PRO_STORAGE_OPTIONS: DeviceStorageCapacity[] = ['128GB', '256GB', '512GB'];
export const IPHONE_13_PRO_STORAGE_OPTIONS: DeviceStorageCapacity[] = ['128GB', '256GB', '512GB', '1TB'];
export const IPHONE_16_STORAGE_OPTIONS: DeviceStorageCapacity[] = ['128GB', '256GB', '512GB'];
export const IPHONE_18_PRO_STORAGE_OPTIONS: DeviceStorageCapacity[] = ['256GB', '512GB', '1TB', '2TB'];
export const SAMSUNG_Z_FOLD_8_STORAGE_OPTIONS: DeviceStorageCapacity[] = ['256GB', '512GB', '1TB'];
export const ANDROID_STORAGE_OPTIONS: DeviceStorageCapacity[] = [
  '32GB',
  '64GB',
  '128GB',
  '256GB',
  '512GB',
];

export const ALL_CHASSIS_COLORS: PhoneChassisColor[] = [
  'orange',
  'skyblue',
  'silver',
  'lightgold',
  'cloudwhite',
  'spaceblack',
  'deserttitanium',
  'naturaltitanium',
  'whitetitanium',
  'blacktitanium',
  'ultramarine',
  'teal',
  'pink',
  'white',
  'black',
  'blue',
  'steel',
  'darkred',
  'navyblue',
  'ash',
  'glacier',
  'burgundy',
  'lavender',
  'graphite',
  'cream',
  'pistachio',
  'gold',
  'pacificblue',
  'sierrablue',
  'alpinegreen',
];

export const IPHONE_12_PRO_COLORS: PhoneChassisColor[] = [
  'silver',
  'graphite',
  'gold',
  'pacificblue',
];

export const IPHONE_13_PRO_COLORS: PhoneChassisColor[] = [
  'graphite',
  'gold',
  'silver',
  'sierrablue',
  'alpinegreen',
];

export const IPHONE_16_PRO_COLORS: PhoneChassisColor[] = [
  'deserttitanium',
  'naturaltitanium',
  'whitetitanium',
  'blacktitanium',
];

export const IPHONE_16_COLORS: PhoneChassisColor[] = [
  'ultramarine',
  'teal',
  'pink',
  'white',
  'black',
];

export const IPHONE_17_PRO_COLORS: PhoneChassisColor[] = ['orange', 'skyblue', 'silver'];
export const IPHONE_17_AIR_COLORS: PhoneChassisColor[] = [
  'skyblue',
  'lightgold',
  'cloudwhite',
  'spaceblack',
];

export const IPHONE_18_PRO_COLORS: PhoneChassisColor[] = [
  'black',
  'silver',
  'glacier',
  'burgundy',
];

export const SAMSUNG_Z_FOLD_8_COLORS: PhoneChassisColor[] = [
  'lavender',
  'graphite',
  'cream',
  'pistachio',
];

export const ANDROID_COLORS: PhoneChassisColor[] = [
  'black',
  'blue',
  'steel',
  'silver',
  'white',
  'darkred',
  'skyblue',
  'navyblue',
  'ash',
];

export const PHONE_CHASSIS_COLOR_OPTIONS: Array<{
  id: PhoneChassisColor;
  label: string;
  swatchStyle: string;
  accentHex: string;
}> = [
  {
    id: 'deserttitanium',
    label: 'Desert Titanium',
    swatchStyle: 'linear-gradient(145deg, #e7d1bd 0%, #c19e82 100%)',
    accentHex: '#c9a68a',
  },
  {
    id: 'naturaltitanium',
    label: 'Natural Titanium',
    swatchStyle: 'linear-gradient(145deg, #d7d5ce 0%, #9b988e 100%)',
    accentHex: '#aba89e',
  },
  {
    id: 'whitetitanium',
    label: 'White Titanium',
    swatchStyle: 'linear-gradient(145deg, #ffffff 0%, #e4e6ea 100%)',
    accentHex: '#eceef2',
  },
  {
    id: 'blacktitanium',
    label: 'Black Titanium',
    swatchStyle: 'linear-gradient(145deg, #4b4d52 0%, #1d1e21 100%)',
    accentHex: '#2f3136',
  },
  {
    id: 'ultramarine',
    label: 'Ultramarine',
    swatchStyle: 'linear-gradient(145deg, #98a8ff 0%, #5c6ef2 100%)',
    accentHex: '#7384f8',
  },
  {
    id: 'teal',
    label: 'Teal',
    swatchStyle: 'linear-gradient(145deg, #9adbd4 0%, #52aba3 100%)',
    accentHex: '#6ec0b8',
  },
  {
    id: 'pink',
    label: 'Pink',
    swatchStyle: 'linear-gradient(145deg, #f8a9dc 0%, #df6cb4 100%)',
    accentHex: '#eb83c5',
  },
  {
    id: 'white',
    label: 'White',
    swatchStyle: 'linear-gradient(145deg, #ffffff 0%, #e8ecf2 100%)',
    accentHex: '#f1f5f9',
  },
  {
    id: 'black',
    label: 'Black',
    swatchStyle: 'linear-gradient(145deg, #424449 0%, #17181c 100%)',
    accentHex: '#27292e',
  },
  {
    id: 'blue',
    label: 'Blue',
    swatchStyle: 'linear-gradient(145deg, #3b82f6 0%, #1d4ed8 100%)',
    accentHex: '#2563eb',
  },
  {
    id: 'steel',
    label: 'Steel',
    swatchStyle: 'linear-gradient(145deg, #94a3b8 0%, #475569 100%)',
    accentHex: '#64748b',
  },
  {
    id: 'darkred',
    label: 'Dark Red',
    swatchStyle: 'linear-gradient(145deg, #b91c1c 0%, #6b0f1a 100%)',
    accentHex: '#8b1420',
  },
  {
    id: 'navyblue',
    label: 'Navy Blue',
    swatchStyle: 'linear-gradient(145deg, #273e6b 0%, #111f3d 100%)',
    accentHex: '#1b2f57',
  },
  {
    id: 'ash',
    label: 'Ash',
    swatchStyle: 'linear-gradient(145deg, #c4c9d0 0%, #7d8590 100%)',
    accentHex: '#9aa2ad',
  },
  {
    id: 'orange',
    label: 'Orange',
    swatchStyle: 'linear-gradient(145deg, #f8934e 0%, #dc611e 100%)',
    accentHex: '#e87735',
  },
  {
    id: 'skyblue',
    label: 'Sky Blue',
    swatchStyle: 'linear-gradient(145deg, #9ed5ff 0%, #4b9ee2 100%)',
    accentHex: '#63b3ed',
  },
  {
    id: 'silver',
    label: 'Silver',
    swatchStyle: 'linear-gradient(145deg, #f4f6f8 0%, #b8bfc9 100%)',
    accentHex: '#cbd5e1',
  },
  {
    id: 'lightgold',
    label: 'Light Gold',
    swatchStyle: 'linear-gradient(145deg, #fcf6e3 0%, #dfcf9f 100%)',
    accentHex: '#dfcf9f',
  },
  {
    id: 'cloudwhite',
    label: 'Cloud White',
    swatchStyle: 'linear-gradient(145deg, #ffffff 0%, #e4e8ef 100%)',
    accentHex: '#f1f5f9',
  },
  {
    id: 'spaceblack',
    label: 'Space Black',
    swatchStyle: 'linear-gradient(145deg, #3c3e42 0%, #141518 100%)',
    accentHex: '#27272a',
  },
  {
    id: 'glacier',
    label: 'Glacier',
    swatchStyle: 'linear-gradient(145deg, #c7d9ea 0%, #8faac6 100%)',
    accentHex: '#9fb8d1',
  },
  {
    id: 'burgundy',
    label: 'Burgundy',
    swatchStyle: 'linear-gradient(145deg, #7f3154 0%, #44162c 100%)',
    accentHex: '#632340',
  },
  {
    id: 'lavender',
    label: 'Lavender',
    swatchStyle: 'linear-gradient(145deg, #ddd4ea 0%, #b5a7cb 100%)',
    accentHex: '#c6bad8',
  },
  {
    id: 'graphite',
    label: 'Graphite',
    swatchStyle: 'linear-gradient(145deg, #565d68 0%, #2f343c 100%)',
    accentHex: '#434952',
  },
  {
    id: 'cream',
    label: 'Cream',
    swatchStyle: 'linear-gradient(145deg, #ffffff 0%, #eceae4 100%)',
    accentHex: '#f5f4f0',
  },
  {
    id: 'pistachio',
    label: 'Pistachio',
    swatchStyle: 'linear-gradient(145deg, #dbe6e3 0%, #adc0bb 100%)',
    accentHex: '#c5d4d0',
  },
  {
    id: 'gold',
    label: 'Gold',
    swatchStyle: 'linear-gradient(145deg, #f3e4c3 0%, #c9ab72 100%)',
    accentHex: '#dfc590',
  },
  {
    id: 'pacificblue',
    label: 'Pacific Blue',
    swatchStyle: 'linear-gradient(145deg, #4b6c84 0%, #244054 100%)',
    accentHex: '#35566e',
  },
  {
    id: 'sierrablue',
    label: 'Sierra Blue',
    swatchStyle: 'linear-gradient(145deg, #b6cde0 0%, #7d9cb8 100%)',
    accentHex: '#9ab4cc',
  },
  {
    id: 'alpinegreen',
    label: 'Alpine Green',
    swatchStyle: 'linear-gradient(145deg, #687d6c 0%, #3b4f3f 100%)',
    accentHex: '#526856',
  },
];

export function isValidChassisColor(raw: unknown): raw is PhoneChassisColor {
  return typeof raw === 'string' && ALL_CHASSIS_COLORS.includes(raw as PhoneChassisColor);
}

export function isValidAndroidCameraType(raw: unknown): raw is AndroidCameraType {
  return (
    raw === 'cam1' ||
    raw === 'cam2' ||
    raw === 'cam3' ||
    raw === 'cam4' ||
    raw === 'cam5' ||
    raw === 'cam6' ||
    raw === 'cam7' ||
    raw === 'cam8' ||
    raw === 'cam9'
  );
}

export function isValidAndroidInterfaceType(raw: unknown): raw is AndroidInterfaceType {
  return raw === 'waterdrop' || raw === 'punchhole';
}

export function getColorsForDeviceModel(
  model: ShopitDeviceModelLabel | DeviceModel
): typeof PHONE_CHASSIS_COLOR_OPTIONS {
  let allowed: PhoneChassisColor[];
  if (model === 'Samsung Z Fold 8' || model === 'samsungZFold8') {
    allowed = SAMSUNG_Z_FOLD_8_COLORS;
  } else if (model === 'iPhone 12 Pro' || model === 'iPhone12Pro') {
    allowed = IPHONE_12_PRO_COLORS;
  } else if (model === 'iPhone 13 Pro' || model === 'iPhone13Pro') {
    allowed = IPHONE_13_PRO_COLORS;
  } else if (model === 'iPhone 18 Pro' || model === 'iPhone18Pro') {
    allowed = IPHONE_18_PRO_COLORS;
  } else if (model === 'Android' || model === 'android') {
    allowed = ANDROID_COLORS;
  } else if (model === 'iPhone 16 Pro' || model === 'iPhone16Pro') {
    allowed = IPHONE_16_PRO_COLORS;
  } else if (
    model === 'iPhone 16' ||
    model === 'iPhone16' ||
    model === 'iPhone 16 Plus' ||
    model === 'iPhone16Plus'
  ) {
    allowed = IPHONE_16_COLORS;
  } else if (model === 'iPhone 17 Air' || model === 'iPhone17Air') {
    allowed = IPHONE_17_AIR_COLORS;
  } else {
    allowed = IPHONE_17_PRO_COLORS;
  }
  return PHONE_CHASSIS_COLOR_OPTIONS.filter((opt) => allowed.includes(opt.id));
}

export function getStorageOptionsForDeviceModel(
  model: ShopitDeviceModelLabel | DeviceModel
): DeviceStorageCapacity[] {
  if (model === 'iPhone 12 Pro' || model === 'iPhone12Pro') {
    return IPHONE_12_PRO_STORAGE_OPTIONS;
  }
  if (model === 'iPhone 13 Pro' || model === 'iPhone13Pro') {
    return IPHONE_13_PRO_STORAGE_OPTIONS;
  }
  if (model === 'iPhone 18 Pro' || model === 'iPhone18Pro') {
    return IPHONE_18_PRO_STORAGE_OPTIONS;
  }
  if (model === 'Samsung Z Fold 8' || model === 'samsungZFold8') {
    return SAMSUNG_Z_FOLD_8_STORAGE_OPTIONS;
  }
  if (model === 'Android' || model === 'android') {
    return ANDROID_STORAGE_OPTIONS;
  }
  if (
    model === 'iPhone 16 Pro' ||
    model === 'iPhone16Pro' ||
    model === 'iPhone 16 Plus' ||
    model === 'iPhone16Plus' ||
    model === 'iPhone 16' ||
    model === 'iPhone16'
  ) {
    return IPHONE_16_STORAGE_OPTIONS;
  }
  return DEVICE_STORAGE_OPTIONS;
}

export function toDeviceModel(
  modelLabel?: string | null
):
  | 'iPhone12Pro'
  | 'iPhone13Pro'
  | 'iPhone16'
  | 'iPhone16Plus'
  | 'iPhone16Pro'
  | 'iPhone17Air'
  | 'iPhone17Pro'
  | 'iPhone18Pro'
  | 'samsungZFold8'
  | 'android' {
  if (modelLabel === 'Samsung Z Fold 8' || modelLabel === 'samsungZFold8') return 'samsungZFold8';
  if (modelLabel === 'iPhone 12 Pro' || modelLabel === 'iPhone12Pro') return 'iPhone12Pro';
  if (modelLabel === 'iPhone 13 Pro' || modelLabel === 'iPhone13Pro') return 'iPhone13Pro';
  if (modelLabel === 'iPhone 18 Pro' || modelLabel === 'iPhone18Pro') return 'iPhone18Pro';
  if (modelLabel === 'Android' || modelLabel === 'android') return 'android';
  if (modelLabel === 'iPhone 16 Pro' || modelLabel === 'iPhone16Pro') return 'iPhone16Pro';
  if (modelLabel === 'iPhone 16 Plus' || modelLabel === 'iPhone16Plus') return 'iPhone16Plus';
  if (modelLabel === 'iPhone 16' || modelLabel === 'iPhone16') return 'iPhone16';
  if (modelLabel === 'iPhone 17 Air' || modelLabel === 'iPhone17Air') return 'iPhone17Air';
  if (modelLabel === 'iPhone 17 Pro' || modelLabel === 'iPhone17Pro') return 'iPhone17Pro';
  return 'android';
}

export function formatDeviceModelLabel(model: DeviceModel, customAndroidName?: string): string {
  if (model === 'samsungZFold8') return 'Samsung Z Fold 8';
  if (model === 'iPhone12Pro') return 'iPhone 12 Pro';
  if (model === 'iPhone13Pro') return 'iPhone 13 Pro';
  if (model === 'iPhone18Pro') return 'iPhone 18 Pro';
  if (model === 'android') return customAndroidName?.trim() || readAndroidPhoneName();
  if (model === 'iPhone16Pro') return 'iPhone 16 Pro';
  if (model === 'iPhone16Plus') return 'iPhone 16 Plus';
  if (model === 'iPhone16') return 'iPhone 16';
  if (model === 'iPhone17Air') return 'iPhone 17 Air';
  if (model === 'iPhone17Pro') return 'iPhone 17 Pro';
  return 'iPhone 17';
}

export function isGoogleAccountDevice(model: DeviceModel = readDeviceModel()): boolean {
  return model === 'android' || model === 'samsungZFold8';
}

export function supportsRealFileSharing(model: DeviceModel = readDeviceModel()): boolean {
  return model === 'iPhone18Pro' || model === 'samsungZFold8';
}

export function isFoldableDevice(model: DeviceModel = readDeviceModel()): boolean {
  return model === 'samsungZFold8';
}

export type ActionButtonSystemAction =
  | 'screenshot'
  | 'screen-record'
  | 'flashlight'
  | 'toggle-mute';

export type ActionButtonConfig =
  | {
      type: 'system';
      action: ActionButtonSystemAction;
      label: string;
    }
  | {
      type: 'app';
      appId: string;
      appName: string;
    };

export interface ActionButtonSystemOption {
  action: ActionButtonSystemAction;
  label: string;
  description: string;
}

export interface InstalledAppOption {
  id: string;
  name: string;
  color: string;
}

export const DEVICE_MODEL_STORAGE_KEY = 'deviceModel';
export const ACTION_BUTTON_CONFIG_STORAGE_KEY = 'actionButtonConfig';
export const FLASHLIGHT_STORAGE_KEY = 'cc_flashlight';
export const PHONE_CHASSIS_COLOR_STORAGE_KEY = 'ios_phone_chassis_color';
export const DEVICE_STORAGE_KEY = 'ios_device_storage';
export const DEVICE_NAME_STORAGE_KEY = 'ios_device_name';
export const DEVICE_NAME_CUSTOM_KEY = 'ios_device_name_custom';

export const ANDROID_PHONE_NAME_KEY = 'ios_android_phone_name';
export const ANDROID_CAMERA_TYPE_KEY = 'ios_android_camera_type';
export const ANDROID_INTERFACE_TYPE_KEY = 'ios_android_interface_type';
export const ANDROID_BATTERY_MAH_KEY = 'ios_android_battery_mah';
export const ANDROID_HAS_SIDE_FINGERPRINT_KEY = 'ios_android_has_side_fingerprint';
export const FINGERPRINT_ENABLED_KEY = 'ios_fingerprint_enabled';

export const DEVICE_MODEL_UPDATED_EVENT = 'ios_device_model_updated';
export const ACTION_BUTTON_UPDATED_EVENT = 'ios_action_button_updated';
export const FLASHLIGHT_UPDATED_EVENT = 'cc_flashlight_change';
export const PHONE_CHASSIS_COLOR_UPDATED_EVENT = 'ios_phone_chassis_color_updated';
export const DEVICE_STORAGE_UPDATED_EVENT = 'ios_device_storage_updated';
export const DEVICE_NAME_UPDATED_EVENT = 'ios_device_name_updated';
export const ANDROID_SPECS_UPDATED_EVENT = 'ios_android_specs_updated';
export const FINGERPRINT_UPDATED_EVENT = 'ios_fingerprint_updated';

export const FOLD_UNFOLDED_KEY = 'ios_fold_unfolded';
export const FOLD_ACTIVE_SCREEN_KEY = 'ios_fold_active_screen';
export const FOLD_WALLPAPER_1_KEY = 'ios_fold_wallpaper_1';
export const FOLD_WALLPAPER_2_KEY = 'ios_fold_wallpaper_2';
export const FOLD_STATE_UPDATED_EVENT = 'ios_fold_state_updated';
export const FOLD_MULTITASK_EVENT = 'ios_fold_multitask_update';

export const DEFAULT_ANDROID_PHONE_NAME = 'Tecno Pop 10';
export const DEFAULT_ANDROID_CAMERA_TYPE: AndroidCameraType = 'cam6';
export const DEFAULT_ANDROID_INTERFACE_TYPE: AndroidInterfaceType = 'waterdrop';
export const DEFAULT_ANDROID_BATTERY_MAH = 5000;
export const DEFAULT_ANDROID_HAS_SIDE_FINGERPRINT = false;

export const SYSTEM_ACTION_OPTIONS: ActionButtonSystemOption[] = [
  {
    action: 'screenshot',
    label: 'Screenshot',
    description: 'Capture & download current screen immediately',
  },
  {
    action: 'screen-record',
    label: 'Screen Record',
    description: 'Start or stop screen video recording',
  },
  {
    action: 'flashlight',
    label: 'Flashlight',
    description: 'Toggle the rear LED torch on or off',
  },
  {
    action: 'toggle-mute',
    label: 'Toggle Mute',
    description: 'Switch between Ring and Silent mode',
  },
];

export const DEFAULT_ACTION_BUTTON_CONFIG: ActionButtonConfig = {
  type: 'system',
  action: 'screenshot',
  label: 'Screenshot',
};

export function readDeviceModel(): DeviceModel {
  try {
    const raw = localStorage.getItem(DEVICE_MODEL_STORAGE_KEY);
    if (raw === 'samsungZFold8') return 'samsungZFold8';
    if (raw === 'iPhone12Pro') return 'iPhone12Pro';
    if (raw === 'iPhone13Pro') return 'iPhone13Pro';
    if (raw === 'iPhone18Pro') return 'iPhone18Pro';
    if (raw === 'iPhone16') return 'iPhone16';
    if (raw === 'iPhone16Plus') return 'iPhone16Plus';
    if (raw === 'iPhone16Pro') return 'iPhone16Pro';
    if (raw === 'iPhone17Air') return 'iPhone17Air';
    if (raw === 'iPhone17Pro') return 'iPhone17Pro';
    if (raw === 'standard') return 'standard';
    if (raw === 'android') return 'android';
    return 'android';
  } catch {
    return 'android';
  }
}

export function setDeviceModel(model: DeviceModel): void {
  try {
    localStorage.setItem(DEVICE_MODEL_STORAGE_KEY, model);
  } catch {
    // ignore storage failures
  }
  window.dispatchEvent(new CustomEvent(DEVICE_MODEL_UPDATED_EVENT, { detail: { model } }));
}

export function readAndroidPhoneName(): string {
  try {
    const raw = localStorage.getItem(ANDROID_PHONE_NAME_KEY);
    if (raw && raw.trim().length > 0) return raw.trim();
    return DEFAULT_ANDROID_PHONE_NAME;
  } catch {
    return DEFAULT_ANDROID_PHONE_NAME;
  }
}

export function setAndroidPhoneName(name: string): void {
  const clean = name.trim() || DEFAULT_ANDROID_PHONE_NAME;
  try {
    localStorage.setItem(ANDROID_PHONE_NAME_KEY, clean);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(ANDROID_SPECS_UPDATED_EVENT, { detail: { phoneName: clean } }));
}

export function readAndroidCameraType(): AndroidCameraType {
  try {
    const raw = localStorage.getItem(ANDROID_CAMERA_TYPE_KEY);
    if (isValidAndroidCameraType(raw)) return raw;
    return DEFAULT_ANDROID_CAMERA_TYPE;
  } catch {
    return DEFAULT_ANDROID_CAMERA_TYPE;
  }
}

export function setAndroidCameraType(cameraType: AndroidCameraType): void {
  try {
    localStorage.setItem(ANDROID_CAMERA_TYPE_KEY, cameraType);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(ANDROID_SPECS_UPDATED_EVENT, { detail: { cameraType } }));
}

export function readAndroidInterfaceType(): AndroidInterfaceType {
  try {
    const raw = localStorage.getItem(ANDROID_INTERFACE_TYPE_KEY);
    if (isValidAndroidInterfaceType(raw)) return raw;
    return DEFAULT_ANDROID_INTERFACE_TYPE;
  } catch {
    return DEFAULT_ANDROID_INTERFACE_TYPE;
  }
}

export function setAndroidInterfaceType(interfaceType: AndroidInterfaceType): void {
  try {
    localStorage.setItem(ANDROID_INTERFACE_TYPE_KEY, interfaceType);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(ANDROID_SPECS_UPDATED_EVENT, { detail: { interfaceType } }));
}

export function readAndroidBatteryMah(): number {
  try {
    const raw = Number(localStorage.getItem(ANDROID_BATTERY_MAH_KEY));
    if (Number.isFinite(raw) && raw >= 1000) return raw;
    return DEFAULT_ANDROID_BATTERY_MAH;
  } catch {
    return DEFAULT_ANDROID_BATTERY_MAH;
  }
}

export function setAndroidBatteryMah(mah: number): void {
  const valid = Number.isFinite(mah) && mah >= 1000 ? Math.round(mah) : DEFAULT_ANDROID_BATTERY_MAH;
  try {
    localStorage.setItem(ANDROID_BATTERY_MAH_KEY, String(valid));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(ANDROID_SPECS_UPDATED_EVENT, { detail: { batteryMah: valid } }));
}

export function readAndroidHasSideFingerprint(): boolean {
  try {
    return localStorage.getItem(ANDROID_HAS_SIDE_FINGERPRINT_KEY) === 'true';
  } catch {
    return DEFAULT_ANDROID_HAS_SIDE_FINGERPRINT;
  }
}

export function setAndroidHasSideFingerprint(hasSensor: boolean): void {
  try {
    localStorage.setItem(ANDROID_HAS_SIDE_FINGERPRINT_KEY, String(Boolean(hasSensor)));
  } catch {
    // ignore
  }
  window.dispatchEvent(
    new CustomEvent(ANDROID_SPECS_UPDATED_EVENT, { detail: { hasSideFingerprint: Boolean(hasSensor) } })
  );
}

export function readFingerprintEnabled(): boolean {
  try {
    return localStorage.getItem(FINGERPRINT_ENABLED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setFingerprintEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(FINGERPRINT_ENABLED_KEY, String(Boolean(enabled)));
  } catch {
    // ignore
  }
  window.dispatchEvent(
    new CustomEvent(FINGERPRINT_UPDATED_EVENT, { detail: { enabled: Boolean(enabled) } })
  );
}

export function readPhoneChassisColor(): PhoneChassisColor {
  try {
    const raw = localStorage.getItem(PHONE_CHASSIS_COLOR_STORAGE_KEY);
    if (isValidChassisColor(raw)) {
      return raw;
    }
    return readDeviceModel() === 'android' ? 'navyblue' : 'orange';
  } catch {
    return 'navyblue';
  }
}

export function setPhoneChassisColor(color: PhoneChassisColor): void {
  try {
    localStorage.setItem(PHONE_CHASSIS_COLOR_STORAGE_KEY, color);
  } catch {
    // ignore storage failures
  }
  window.dispatchEvent(
    new CustomEvent(PHONE_CHASSIS_COLOR_UPDATED_EVENT, { detail: { color } })
  );
}

export function readDeviceStorage(): DeviceStorageCapacity {
  try {
    const raw = localStorage.getItem(DEVICE_STORAGE_KEY);
    if (
      raw === '32GB' ||
      raw === '64GB' ||
      raw === '128GB' ||
      raw === '256GB' ||
      raw === '512GB' ||
      raw === '1TB' ||
      raw === '2TB'
    ) {
      return raw;
    }
    return readDeviceModel() === 'android' ? '64GB' : '256GB';
  } catch {
    return '64GB';
  }
}

// =========================================================================
// SAMSUNG Z FOLD 8 STATE (Fold/Unfold, Other Screen 1/2, Dual Wallpapers)
// =========================================================================

export function readFoldUnfolded(): boolean {
  try {
    return localStorage.getItem(FOLD_UNFOLDED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setFoldUnfolded(unfolded: boolean): void {
  try {
    localStorage.setItem(FOLD_UNFOLDED_KEY, String(unfolded));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(FOLD_STATE_UPDATED_EVENT, { detail: { unfolded } }));
}

export function readFoldActiveScreen(): 1 | 2 {
  try {
    return localStorage.getItem(FOLD_ACTIVE_SCREEN_KEY) === '2' ? 2 : 1;
  } catch {
    return 1;
  }
}

export function setFoldActiveScreen(screen: 1 | 2): void {
  try {
    localStorage.setItem(FOLD_ACTIVE_SCREEN_KEY, String(screen));
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(FOLD_STATE_UPDATED_EVENT, { detail: { screen } }));
}

export function readFoldWallpaper(screen: 1 | 2): string | null {
  try {
    const val = localStorage.getItem(screen === 2 ? FOLD_WALLPAPER_2_KEY : FOLD_WALLPAPER_1_KEY);
    return val && val.trim() ? val : null;
  } catch {
    return null;
  }
}

export function setFoldWallpapers(wp: string, targets: { screen1: boolean; screen2: boolean }): void {
  try {
    if (targets.screen1) localStorage.setItem(FOLD_WALLPAPER_1_KEY, wp);
    if (targets.screen2) localStorage.setItem(FOLD_WALLPAPER_2_KEY, wp);
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(FOLD_STATE_UPDATED_EVENT, { detail: { wallpaperUpdated: true } }));
}

export function dispatchFoldMultitask(leftApp: string | null, rightApp: string | null): void {
  window.dispatchEvent(
    new CustomEvent<{ leftApp: string | null; rightApp: string | null }>(FOLD_MULTITASK_EVENT, {
      detail: { leftApp, rightApp },
    })
  );
}

export function setDeviceStorage(storage: DeviceStorageCapacity): void {
  try {
    localStorage.setItem(DEVICE_STORAGE_KEY, storage);
  } catch {
    // ignore storage failures
  }
  window.dispatchEvent(
    new CustomEvent(DEVICE_STORAGE_UPDATED_EVENT, { detail: { storage } })
  );
}

export function formatDefaultDeviceName(
  firstName?: string | null,
  model: DeviceModel = readDeviceModel(),
  customAndroidName?: string
): string {
  if (model === 'android') {
    return customAndroidName?.trim() || readAndroidPhoneName();
  }
  let cleanFirst = (firstName || '').trim().split(/\s+/)[0] || '';
  if (!cleanFirst) {
    try {
      cleanFirst = (localStorage.getItem('ios_firstName') || 'Edward').trim().split(/\s+/)[0] || 'Edward';
    } catch {
      cleanFirst = 'Edward';
    }
  }
  const modelLabel = formatDeviceModelLabel(model);
  return `${cleanFirst}'s ${modelLabel}`;
}

export function readDeviceName(firstNameFallback?: string): string {
  const model = readDeviceModel();
  if (model === 'android') {
    return readAndroidPhoneName();
  }
  try {
    const saved = localStorage.getItem(DEVICE_NAME_STORAGE_KEY);
    if (saved && saved.trim().length > 0) {
      return saved;
    }
  } catch {
    // ignore
  }
  return formatDefaultDeviceName(firstNameFallback, model);
}

export function setDeviceName(name: string, markCustom = true): void {
  try {
    localStorage.setItem(DEVICE_NAME_STORAGE_KEY, name);
    if (markCustom) {
      localStorage.setItem(DEVICE_NAME_CUSTOM_KEY, 'true');
    } else {
      localStorage.removeItem(DEVICE_NAME_CUSTOM_KEY);
    }
    if (readDeviceModel() === 'android' && name.trim().length > 0) {
      localStorage.setItem(ANDROID_PHONE_NAME_KEY, name.trim());
    }
  } catch {
    // ignore
  }
  window.dispatchEvent(new CustomEvent(DEVICE_NAME_UPDATED_EVENT, { detail: { name } }));
  if (readDeviceModel() === 'android') {
    window.dispatchEvent(new CustomEvent(ANDROID_SPECS_UPDATED_EVENT, { detail: { phoneName: name.trim() } }));
  }
}

export function isDeviceNameCustomized(): boolean {
  try {
    return localStorage.getItem(DEVICE_NAME_CUSTOM_KEY) === 'true';
  } catch {
    return false;
  }
}

export function readActionButtonConfig(): ActionButtonConfig {
  try {
    const raw = localStorage.getItem(ACTION_BUTTON_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_ACTION_BUTTON_CONFIG;

    if (raw.startsWith('{')) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.type === 'system' && typeof parsed.action === 'string') {
        const matched = SYSTEM_ACTION_OPTIONS.find((opt) => opt.action === parsed.action);
        if (matched) {
          return { type: 'system', action: matched.action, label: matched.label };
        }
      }
      if (parsed && parsed.type === 'app' && typeof parsed.appId === 'string') {
        return {
          type: 'app',
          appId: parsed.appId,
          appName: typeof parsed.appName === 'string' ? parsed.appName : parsed.appId,
        };
      }
    } else {
      const matched = SYSTEM_ACTION_OPTIONS.find((opt) => opt.action === raw);
      if (matched) {
        return { type: 'system', action: matched.action, label: matched.label };
      }
    }
  } catch {
    // fallback to default
  }
  return DEFAULT_ACTION_BUTTON_CONFIG;
}

export function saveActionButtonConfig(config: ActionButtonConfig): void {
  try {
    localStorage.setItem(ACTION_BUTTON_CONFIG_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage failures
  }
  window.dispatchEvent(new CustomEvent(ACTION_BUTTON_UPDATED_EVENT, { detail: { config } }));
}

export function getInstalledSimulatorApps(storeItems: AppStoreItem[] = []): InstalledAppOption[] {
  const seen = new Set<string>();
  const result: InstalledAppOption[] = [];

  const pushApp = (id: string, name: string, color: string) => {
    if (!id || seen.has(id)) return;
    seen.add(id);
    result.push({ id, name, color });
  };

  for (const app of INITIAL_APPS) {
    pushApp(app.id, app.name, app.color);
  }
  for (const app of DOCK_APPS) {
    pushApp(app.id, app.name, app.color);
  }
  pushApp('calculator', 'Calculator', 'bg-zinc-900');

  for (const item of storeItems) {
    if (item.isInstalled) {
      pushApp(item.id, item.name, item.iconColor || 'bg-zinc-800');
    }
  }

  return result;
}

export function formatActionButtonSummary(config: ActionButtonConfig): string {
  if (config.type === 'app') {
    return `Open ${config.appName}`;
  }
  const sys = SYSTEM_ACTION_OPTIONS.find((o) => o.action === config.action);
  return sys ? sys.label : config.label;
}

export function useHardwareState() {
  const [deviceModel, setDeviceModelState] = useState<DeviceModel>(() => readDeviceModel());
  const [actionButtonConfig, setActionButtonConfigState] = useState<ActionButtonConfig>(() =>
    readActionButtonConfig()
  );
  const [chassisColor, setChassisColorState] = useState<PhoneChassisColor>(() =>
    readPhoneChassisColor()
  );
  const [deviceStorage, setDeviceStorageState] = useState<DeviceStorageCapacity>(() =>
    readDeviceStorage()
  );
  const [deviceName, setDeviceNameState] = useState<string>(() => readDeviceName());
  const [androidPhoneName, setAndroidPhoneNameState] = useState<string>(() => readAndroidPhoneName());
  const [androidCameraType, setAndroidCameraTypeState] = useState<AndroidCameraType>(() =>
    readAndroidCameraType()
  );
  const [androidInterfaceType, setAndroidInterfaceTypeState] = useState<AndroidInterfaceType>(() =>
    readAndroidInterfaceType()
  );
  const [androidBatteryMah, setAndroidBatteryMahState] = useState<number>(() =>
    readAndroidBatteryMah()
  );
  const [androidHasSideFingerprint, setAndroidHasSideFingerprintState] = useState<boolean>(() =>
    readAndroidHasSideFingerprint()
  );
  const [fingerprintEnabled, setFingerprintEnabledState] = useState<boolean>(() =>
    readFingerprintEnabled()
  );

  const [foldUnfolded, setFoldUnfoldedState] = useState<boolean>(() => readFoldUnfolded());
  const [foldActiveScreen, setFoldActiveScreenState] = useState<1 | 2>(() => readFoldActiveScreen());
  const [foldWallpaper1, setFoldWallpaper1State] = useState<string | null>(() => readFoldWallpaper(1));
  const [foldWallpaper2, setFoldWallpaper2State] = useState<string | null>(() => readFoldWallpaper(2));

  useEffect(() => {
    const syncModel = () => {
      setDeviceModelState(readDeviceModel());
      setDeviceNameState(readDeviceName());
      setChassisColorState(readPhoneChassisColor());
      setDeviceStorageState(readDeviceStorage());
    };
    const syncAction = () => setActionButtonConfigState(readActionButtonConfig());
    const syncColor = () => setChassisColorState(readPhoneChassisColor());
    const syncStorage = () => setDeviceStorageState(readDeviceStorage());
    const syncName = () => setDeviceNameState(readDeviceName());
    const syncAndroid = () => {
      setAndroidPhoneNameState(readAndroidPhoneName());
      setAndroidCameraTypeState(readAndroidCameraType());
      setAndroidInterfaceTypeState(readAndroidInterfaceType());
      setAndroidBatteryMahState(readAndroidBatteryMah());
      setAndroidHasSideFingerprintState(readAndroidHasSideFingerprint());
      setDeviceNameState(readDeviceName());
    };
    const syncFingerprint = () => {
      setFingerprintEnabledState(readFingerprintEnabled());
    };
    const syncFold = () => {
      setFoldUnfoldedState(readFoldUnfolded());
      setFoldActiveScreenState(readFoldActiveScreen());
      setFoldWallpaper1State(readFoldWallpaper(1));
      setFoldWallpaper2State(readFoldWallpaper(2));
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === DEVICE_MODEL_STORAGE_KEY || e.key === null) syncModel();
      if (e.key === ACTION_BUTTON_CONFIG_STORAGE_KEY || e.key === null) syncAction();
      if (e.key === PHONE_CHASSIS_COLOR_STORAGE_KEY || e.key === null) syncColor();
      if (e.key === DEVICE_STORAGE_KEY || e.key === null) syncStorage();
      if (e.key === DEVICE_NAME_STORAGE_KEY || e.key === null) syncName();
      if (
        e.key === ANDROID_PHONE_NAME_KEY ||
        e.key === ANDROID_CAMERA_TYPE_KEY ||
        e.key === ANDROID_INTERFACE_TYPE_KEY ||
        e.key === ANDROID_BATTERY_MAH_KEY ||
        e.key === ANDROID_HAS_SIDE_FINGERPRINT_KEY ||
        e.key === null
      ) {
        syncAndroid();
      }
      if (e.key === FINGERPRINT_ENABLED_KEY || e.key === null) {
        syncFingerprint();
      }
      if (
        e.key === FOLD_UNFOLDED_KEY ||
        e.key === FOLD_ACTIVE_SCREEN_KEY ||
        e.key === FOLD_WALLPAPER_1_KEY ||
        e.key === FOLD_WALLPAPER_2_KEY ||
        e.key === null
      ) {
        syncFold();
      }
    };

    window.addEventListener(DEVICE_MODEL_UPDATED_EVENT, syncModel);
    window.addEventListener(ACTION_BUTTON_UPDATED_EVENT, syncAction);
    window.addEventListener(PHONE_CHASSIS_COLOR_UPDATED_EVENT, syncColor);
    window.addEventListener(DEVICE_STORAGE_UPDATED_EVENT, syncStorage);
    window.addEventListener(DEVICE_NAME_UPDATED_EVENT, syncName);
    window.addEventListener(ANDROID_SPECS_UPDATED_EVENT, syncAndroid);
    window.addEventListener(FINGERPRINT_UPDATED_EVENT, syncFingerprint);
    window.addEventListener(FOLD_STATE_UPDATED_EVENT, syncFold);
    window.addEventListener('storage', handleStorage);

    return () => {
      window.removeEventListener(DEVICE_MODEL_UPDATED_EVENT, syncModel);
      window.removeEventListener(ACTION_BUTTON_UPDATED_EVENT, syncAction);
      window.removeEventListener(PHONE_CHASSIS_COLOR_UPDATED_EVENT, syncColor);
      window.removeEventListener(DEVICE_STORAGE_UPDATED_EVENT, syncStorage);
      window.removeEventListener(DEVICE_NAME_UPDATED_EVENT, syncName);
      window.removeEventListener(ANDROID_SPECS_UPDATED_EVENT, syncAndroid);
      window.removeEventListener(FINGERPRINT_UPDATED_EVENT, syncFingerprint);
      window.removeEventListener(FOLD_STATE_UPDATED_EVENT, syncFold);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const updateActionButtonConfig = useCallback((config: ActionButtonConfig) => {
    saveActionButtonConfig(config);
    setActionButtonConfigState(config);
  }, []);

  const updateChassisColor = useCallback((color: PhoneChassisColor) => {
    setPhoneChassisColor(color);
    setChassisColorState(color);
  }, []);

  const updateDeviceStorage = useCallback((storage: DeviceStorageCapacity) => {
    setDeviceStorage(storage);
    setDeviceStorageState(storage);
  }, []);

  const updateDeviceName = useCallback((name: string) => {
    setDeviceName(name, true);
    setDeviceNameState(name);
    if (readDeviceModel() === 'android' && name.trim().length > 0) {
      setAndroidPhoneNameState(name.trim());
    }
  }, []);

  const updateAndroidPhoneName = useCallback((name: string) => {
    setAndroidPhoneName(name);
    setAndroidPhoneNameState(name.trim() || DEFAULT_ANDROID_PHONE_NAME);
  }, []);

  const updateFingerprintEnabled = useCallback((enabled: boolean) => {
    setFingerprintEnabled(enabled);
    setFingerprintEnabledState(Boolean(enabled));
  }, []);

  const updateAndroidHasSideFingerprint = useCallback((hasSensor: boolean) => {
    setAndroidHasSideFingerprint(hasSensor);
    setAndroidHasSideFingerprintState(Boolean(hasSensor));
  }, []);

  const isSamsungZFold8 = deviceModel === 'samsungZFold8';
  const isIPhone18Pro = deviceModel === 'iPhone18Pro';
  const isGoogleOS = deviceModel === 'android' || isSamsungZFold8;
  const hasFingerprintHardware =
    isSamsungZFold8 || (deviceModel === 'android' && androidHasSideFingerprint);

  return {
    deviceModel,
    isAndroid: isGoogleOS,
    isGenericAndroid: deviceModel === 'android',
    isSamsungZFold8,
    isIPhone18Pro,
    isIPhone12Pro: deviceModel === 'iPhone12Pro',
    isIPhone13Pro: deviceModel === 'iPhone13Pro',
    isIPhone16: deviceModel === 'iPhone16',
    isIPhone16Plus: deviceModel === 'iPhone16Plus',
    isIPhone16Pro: deviceModel === 'iPhone16Pro',
    isIPhone17Pro: deviceModel === 'iPhone17Pro',
    isIPhone17Air: deviceModel === 'iPhone17Air',
    canShareRealFiles: isIPhone18Pro || isSamsungZFold8,
    foldUnfolded,
    foldActiveScreen,
    foldWallpaper1,
    foldWallpaper2,
    actionButtonConfig,
    updateActionButtonConfig,
    chassisColor,
    updateChassisColor,
    deviceStorage,
    updateDeviceStorage,
    deviceName,
    updateDeviceName,
    androidPhoneName,
    updateAndroidPhoneName,
    androidCameraType,
    androidInterfaceType,
    androidBatteryMah,
    androidHasSideFingerprint,
    updateAndroidHasSideFingerprint,
    fingerprintEnabled,
    updateFingerprintEnabled,
    hasFingerprintHardware,
  };
}
