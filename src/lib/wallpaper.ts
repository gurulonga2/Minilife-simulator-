import React from 'react';
import type { DeviceModel } from './hardware';

import wpIphoneAmberWave from '../assets/images/wp_iphone_amber_wave_1797786719337.jpg';
import wpIphone18Burgundy from '../assets/images/wp_iphone18_burgundy_1797786719997.jpg';
import wpIphone17ProOrange from '../assets/images/wp_iphone17pro_orange_1797786719200.jpg';
import wpIphone17AirIce from '../assets/images/wp_iphone17air_ice_1797786721986.jpg';
import wpIphoneTitaniumSilk from '../assets/images/wp_iphone_titanium_silk_1797786722305.jpg';
import wpIphoneAzureDiscs from '../assets/images/wp_iphone_azure_discs_1797786722830.jpg';
import wpSamsungDunes from '../assets/images/wp_samsung_dunes_1797786723083.jpg';
import wpSamsungGalaxyViolet from '../assets/images/wp_samsung_galaxy_violet_1797786745627.jpg';
import wpSamsungEmeraldSilk from '../assets/images/wp_samsung_emerald_silk_1797786746577.jpg';
import wpSamsungObsidianGold from '../assets/images/wp_samsung_obsidian_gold_1797786745122.jpg';
import wpAndroidEmeraldGeo from '../assets/images/wp_android_emerald_geo_1797786747731.jpg';
import wpAndroidCoralDusk from '../assets/images/wp_android_coral_dusk_1797786748535.jpg';
import wpAndroidCyberBlue from '../assets/images/wp_android_cyber_blue_1797786746431.jpg';

export interface DeviceWallpaperOption {
  id: string;
  name: string;
  value: string;
  badge?: string;
}

export const DEFAULT_WALLPAPER = 'linear-gradient(45deg, #d1fae5 0%, #bfdbfe 50%, #fef3c7 100%)';

export const WALLPAPER_ASSETS = {
  iphoneAmberWave: wpIphoneAmberWave,
  iphone18Burgundy: wpIphone18Burgundy,
  iphone17ProOrange: wpIphone17ProOrange,
  iphone17AirIce: wpIphone17AirIce,
  iphoneTitaniumSilk: wpIphoneTitaniumSilk,
  iphoneAzureDiscs: wpIphoneAzureDiscs,
  samsungDunes: wpSamsungDunes,
  samsungGalaxyViolet: wpSamsungGalaxyViolet,
  samsungEmeraldSilk: wpSamsungEmeraldSilk,
  samsungObsidianGold: wpSamsungObsidianGold,
  androidEmeraldGeo: wpAndroidEmeraldGeo,
  androidCoralDusk: wpAndroidCoralDusk,
  androidCyberBlue: wpAndroidCyberBlue,
};

const ALL_IPHONE_WALLPAPERS: DeviceWallpaperOption[] = [
  { id: 'iphone_amber_wave', name: 'Amber Arc', value: wpIphoneAmberWave, badge: 'All iPhone' },
  { id: 'iphone_titanium_silk', name: 'Titanium Silk', value: wpIphoneTitaniumSilk, badge: 'All iPhone' },
  { id: 'iphone_azure_discs', name: 'Azure Discs', value: wpIphoneAzureDiscs, badge: 'All iPhone' },
];

const IPHONE_17_AIR_PLUS_WALLPAPER: DeviceWallpaperOption = {
  id: 'iphone_air_ice',
  name: 'Cloud Ice',
  value: wpIphone17AirIce,
  badge: '17 Air+',
};

const IPHONE_17_PRO_PLUS_WALLPAPER: DeviceWallpaperOption = {
  id: 'iphone_pro_orange',
  name: 'Cosmic Orange',
  value: wpIphone17ProOrange,
  badge: '17 Pro+',
};

const IPHONE_18_PRO_EXCLUSIVE_WALLPAPER: DeviceWallpaperOption = {
  id: 'iphone_18_burgundy',
  name: 'Burgundy Silk',
  value: wpIphone18Burgundy,
  badge: '18 Pro',
};

const SAMSUNG_WALLPAPERS: DeviceWallpaperOption[] = [
  { id: 'samsung_dunes', name: 'Fold Dunes', value: wpSamsungDunes, badge: 'Fold 8' },
  { id: 'samsung_galaxy_violet', name: 'Galaxy Prism', value: wpSamsungGalaxyViolet, badge: 'One UI' },
  { id: 'samsung_emerald_silk', name: 'Emerald Wing', value: wpSamsungEmeraldSilk, badge: 'One UI' },
  { id: 'samsung_obsidian_gold', name: 'Obsidian Gold', value: wpSamsungObsidianGold, badge: 'One UI' },
];

const ANDROID_WALLPAPERS: DeviceWallpaperOption[] = [
  { id: 'android_default', name: 'Classic Blend', value: DEFAULT_WALLPAPER, badge: 'Default' },
  { id: 'android_emerald_geo', name: 'Material Sage', value: wpAndroidEmeraldGeo, badge: 'Android' },
  { id: 'android_coral_dusk', name: 'Coral Dusk', value: wpAndroidCoralDusk, badge: 'Android' },
  { id: 'android_cyber_blue', name: 'Cyber Wave', value: wpAndroidCyberBlue, badge: 'Android' },
];

const IPHONE_12_PRO_WALLPAPERS: DeviceWallpaperOption[] = [
  {
    id: 'iphone12pro_pacific_blue',
    name: 'Pacific Blue',
    value: '/assets/aistudio/Screenshot_20261225-214116_1ca51dfb.png',
    badge: '12 Pro',
  },
  {
    id: 'iphone12pro_graphite',
    name: 'Graphite',
    value: '/assets/aistudio/Screenshot_20261225-214133_565651a7.png',
    badge: '12 Pro',
  },
  {
    id: 'iphone12pro_dark_geo',
    name: 'Dark Geometric',
    value: '/assets/aistudio/Screenshot_20261225-214154_b76c4a45.png',
    badge: '12 Pro',
  },
];

const IPHONE_13_PRO_WALLPAPERS: DeviceWallpaperOption[] = [
  {
    id: 'iphone13pro_blue_beams',
    name: 'Sierra Blue',
    value: '/assets/aistudio/Screenshot_20261225-213959_6ff60895.png',
    badge: '13 Pro',
  },
  {
    id: 'iphone13pro_purple_beams',
    name: 'Graphite Violet',
    value: '/assets/aistudio/Screenshot_20261225-214030_14c2f4c8.png',
    badge: '13 Pro',
  },
  {
    id: 'iphone13pro_green_beams',
    name: 'Alpine Green',
    value: '/assets/aistudio/Screenshot_20261225-214012_4e3a514f.png',
    badge: '13 Pro',
  },
  {
    id: 'iphone13pro_dark_geo',
    name: 'Dark Geometric',
    value: '/assets/aistudio/Screenshot_20261225-214154_b76c4a45.png',
    badge: '13 Pro',
  },
];

export function getWallpapersForDevice(deviceModel: DeviceModel): DeviceWallpaperOption[] {
  if (deviceModel === 'android') {
    return ANDROID_WALLPAPERS;
  }
  if (deviceModel === 'samsungZFold8') {
    return SAMSUNG_WALLPAPERS;
  }
  if (deviceModel === 'iPhone12Pro') {
    return IPHONE_12_PRO_WALLPAPERS;
  }
  if (deviceModel === 'iPhone13Pro') {
    return IPHONE_13_PRO_WALLPAPERS;
  }
  const list: DeviceWallpaperOption[] = [...ALL_IPHONE_WALLPAPERS];
  if (deviceModel === 'iPhone17Air' || deviceModel === 'iPhone17Pro' || deviceModel === 'iPhone18Pro') {
    list.push(IPHONE_17_AIR_PLUS_WALLPAPER);
  }
  if (deviceModel === 'iPhone17Pro' || deviceModel === 'iPhone18Pro') {
    list.push(IPHONE_17_PRO_PLUS_WALLPAPER);
  }
  if (deviceModel === 'iPhone18Pro') {
    list.push(IPHONE_18_PRO_EXCLUSIVE_WALLPAPER);
  }
  return list;
}

export const PRESET_WALLPAPERS: string[] = [
  wpIphoneAmberWave,
  wpIphoneTitaniumSilk,
  wpIphoneAzureDiscs,
  wpIphone17AirIce,
  wpIphone17ProOrange,
  wpIphone18Burgundy,
  wpSamsungDunes,
  wpSamsungGalaxyViolet,
  wpSamsungEmeraldSilk,
  wpSamsungObsidianGold,
  wpAndroidEmeraldGeo,
  wpAndroidCoralDusk,
  wpAndroidCyberBlue,
];

export function pickNewDistinctWallpaper(previousWallpaper?: string | null): string {
  const prev = (previousWallpaper || '').trim();
  const candidates = PRESET_WALLPAPERS.filter((wp) => wp !== prev && wp !== DEFAULT_WALLPAPER);
  const pool = candidates.length > 0 ? candidates : PRESET_WALLPAPERS;
  return pool[Math.floor(Math.random() * pool.length)] || PRESET_WALLPAPER_FALLBACK;
}

const PRESET_WALLPAPER_FALLBACK = wpIphoneAmberWave;

export function isImageWallpaper(wp: string): boolean {
  if (!wp) return false;
  return (
    wp.startsWith('data:image/') ||
    wp.startsWith('http://') ||
    wp.startsWith('https://') ||
    wp.startsWith('blob:') ||
    wp.startsWith('url(') ||
    wp.startsWith('/') ||
    /\.(jpe?g|png|webp|gif|svg)(\?.*)?$/i.test(wp)
  );
}

const LIGHT_IMAGE_WALLPAPERS = new Set<string>([
  wpIphone17AirIce,
  wpIphoneAzureDiscs,
  wpSamsungDunes,
  wpAndroidEmeraldGeo,
]);

export function isDarkWallpaper(wp: string): boolean {
  if (!wp) return false;
  if (LIGHT_IMAGE_WALLPAPERS.has(wp)) return false;
  if (isImageWallpaper(wp)) return true;
  return wp.includes('#1e3c72') || wp.includes('#0f0c20') || wp.includes('#05040a');
}

export function getWallpaperStyle(wp: string): React.CSSProperties {
  const val = wp || DEFAULT_WALLPAPER;
  if (isImageWallpaper(val)) {
    const bgUrl = val.startsWith('url(') ? val : `url("${val}")`;
    return {
      backgroundImage: bgUrl,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      backgroundRepeat: 'no-repeat'
    };
  }
  return {
    backgroundImage: val,
    backgroundSize: 'cover',
    backgroundPosition: 'center'
  };
}
