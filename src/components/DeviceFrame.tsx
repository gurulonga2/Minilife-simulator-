import React, { useState, useEffect, useRef } from 'react';
import { Plane, Play, Pause, Radio, Bell, BellOff, Lock, Check, Delete, Flashlight, Camera, Eye, Zap, RotateCw, Fingerprint } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Song } from '../types';
import { ControlCenter } from './ControlCenter';
import { AppLockPrompt } from './AppLockPrompt';
import { IPhoneBackView } from './IPhoneBackView';
import { getWallpaperStyle, getWallpapersForDevice, isDarkWallpaper } from '../lib/wallpaper';
import { useConnectivityState } from '../lib/connectivity';
import { useBatteryState, CHARGING_STARTED_EVENT } from '../lib/battery';
import {
  playCameraShutterSound,
  captureScreenToJpegBlob,
  isScreenshotCapturing,
  startSyntheticScreenRecorder,
  SyntheticScreenRecorderHandle,
  triggerFileDownload,
} from '../lib/mediaCapture';
import {
  SystemNotification,
  readSystemNotifications,
  pushSystemNotification,
  removeSystemNotificationById,
  clearAllSystemNotifications,
  formatRelativeNotificationTime
} from '../lib/notifications';
import { getSimulatedTime, SIMULATED_TIME_OFFSET_EVENT } from '../lib/time';
import {
  useHardwareState,
  formatActionButtonSummary,
  FLASHLIGHT_STORAGE_KEY,
  FLASHLIGHT_UPDATED_EVENT,
  PhoneChassisColor,
} from '../lib/hardware';

const FRONT_SIDE_FINISH_STYLES: Record<
  PhoneChassisColor,
  {
    ringClass: string;
    bezelBg: string;
    bezelShadow: string;
    leftBtnGradient: string;
    leftBtnBorder: string;
    rightBtnGradient: string;
    rightBtnBorder: string;
    actionBtnGradient: string;
    actionBtnBorder: string;
    actionAccentBar: string;
    flipBtnClass: string;
    flipIconClass: string;
  }
> = {
  orange: {
    ringClass: 'ring-[2px] ring-[#f07d3a]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(242, 126, 56, 0.72) 0%, #1d120c 2.6%, #09090a 6.5%, #09090a 93.5%, #1d120c 97.4%, rgba(232, 110, 40, 0.72) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.9), inset 2px 0 3px rgba(255, 168, 108, 0.62), inset -2px 0 3px rgba(242, 124, 52, 0.62), inset 0 1.5px 2px rgba(255, 194, 146, 0.35)',
    leftBtnGradient: 'from-[#f89e62] via-[#c75b21] to-[#6b2d0d]',
    leftBtnBorder: 'border-[#ffbe8c]/55',
    rightBtnGradient: 'from-[#f89e62] via-[#c75b21] to-[#6b2d0d]',
    rightBtnBorder: 'border-[#ffbe8c]/55',
    actionBtnGradient: 'from-[#ffae75] via-[#cf6125] to-[#6d2f0e]',
    actionBtnBorder: 'border-[#ffc99e]/60',
    actionAccentBar: 'bg-orange-100/70 group-hover:bg-orange-100',
    flipBtnClass: 'border-orange-400/40 text-orange-100',
    flipIconClass: 'text-orange-400',
  },
  skyblue: {
    ringClass: 'ring-[2px] ring-[#74bef7]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(122, 198, 255, 0.74) 0%, #0e1a26 2.6%, #090a0c 6.5%, #090a0c 93.5%, #0e1a26 97.4%, rgba(92, 174, 242, 0.74) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.9), inset 2px 0 3px rgba(176, 224, 255, 0.66), inset -2px 0 3px rgba(102, 184, 248, 0.66), inset 0 1.5px 2px rgba(210, 238, 255, 0.38)',
    leftBtnGradient: 'from-[#b5e0ff] via-[#5fa7df] to-[#28547a]',
    leftBtnBorder: 'border-[#cde9ff]/60',
    rightBtnGradient: 'from-[#b5e0ff] via-[#5fa7df] to-[#28547a]',
    rightBtnBorder: 'border-[#cde9ff]/60',
    actionBtnGradient: 'from-[#c7e8ff] via-[#68afe6] to-[#2a5880]',
    actionBtnBorder: 'border-[#daf0ff]/65',
    actionAccentBar: 'bg-sky-100/75 group-hover:bg-sky-100',
    flipBtnClass: 'border-sky-400/45 text-sky-100',
    flipIconClass: 'text-sky-400',
  },
  silver: {
    ringClass: 'ring-[2px] ring-[#d5dbe4]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(226, 231, 238, 0.76) 0%, #1c1e22 2.6%, #09090b 6.5%, #09090b 93.5%, #1c1e22 97.4%, rgba(206, 212, 222, 0.76) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.88), inset 2px 0 3px rgba(255, 255, 255, 0.7), inset -2px 0 3px rgba(214, 220, 230, 0.65), inset 0 1.5px 2px rgba(255, 255, 255, 0.44)',
    leftBtnGradient: 'from-[#f4f6f9] via-[#b0b7c2] to-[#565d68]',
    leftBtnBorder: 'border-white/60',
    rightBtnGradient: 'from-[#f4f6f9] via-[#b0b7c2] to-[#565d68]',
    rightBtnBorder: 'border-white/60',
    actionBtnGradient: 'from-[#ffffff] via-[#bcc3ce] to-[#5c636e]',
    actionBtnBorder: 'border-white/70',
    actionAccentBar: 'bg-white/80 group-hover:bg-white',
    flipBtnClass: 'border-zinc-300/45 text-zinc-100',
    flipIconClass: 'text-zinc-300',
  },
  lightgold: {
    ringClass: 'ring-[2px] ring-[#e4d5a5]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(226, 210, 158, 0.78) 0%, #231f13 2.6%, #09090b 6.5%, #09090b 93.5%, #231f13 97.4%, rgba(212, 194, 138, 0.78) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.88), inset 2px 0 3px rgba(255, 248, 224, 0.72), inset -2px 0 3px rgba(216, 198, 144, 0.65), inset 0 1.5px 2px rgba(255, 250, 232, 0.44)',
    leftBtnGradient: 'from-[#fff7df] via-[#cbb67b] to-[#685a32]',
    leftBtnBorder: 'border-[#faefc7]/65',
    rightBtnGradient: 'from-[#fff7df] via-[#cbb67b] to-[#685a32]',
    rightBtnBorder: 'border-[#faefc7]/65',
    actionBtnGradient: 'from-[#fff9e8] via-[#d4bf85] to-[#6f6036]',
    actionBtnBorder: 'border-[#fff2cc]/70',
    actionAccentBar: 'bg-amber-100/80 group-hover:bg-amber-100',
    flipBtnClass: 'border-amber-200/45 text-amber-50',
    flipIconClass: 'text-amber-300',
  },
  cloudwhite: {
    ringClass: 'ring-[2px] ring-[#eef2f7]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(238, 242, 248, 0.8) 0%, #22252b 2.6%, #09090b 6.5%, #09090b 93.5%, #22252b 97.4%, rgba(226, 232, 240, 0.8) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.88), inset 2px 0 3px rgba(255, 255, 255, 0.76), inset -2px 0 3px rgba(226, 232, 240, 0.68), inset 0 1.5px 2px rgba(255, 255, 255, 0.5)',
    leftBtnGradient: 'from-[#ffffff] via-[#d2d8e2] to-[#68707d]',
    leftBtnBorder: 'border-white/70',
    rightBtnGradient: 'from-[#ffffff] via-[#d2d8e2] to-[#68707d]',
    rightBtnBorder: 'border-white/70',
    actionBtnGradient: 'from-[#ffffff] via-[#dce1ea] to-[#707886]',
    actionBtnBorder: 'border-white/75',
    actionAccentBar: 'bg-white/85 group-hover:bg-white',
    flipBtnClass: 'border-slate-200/50 text-white',
    flipIconClass: 'text-slate-200',
  },
  spaceblack: {
    ringClass: 'ring-[2px] ring-[#3b3d44]/90',
    bezelBg:
      'linear-gradient(90deg, rgba(64, 67, 74, 0.85) 0%, #16171a 2.6%, #070709 6.5%, #070709 93.5%, #16171a 97.4%, rgba(56, 59, 66, 0.85) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.92), inset 2px 0 3px rgba(140, 144, 156, 0.36), inset -2px 0 3px rgba(110, 114, 126, 0.32), inset 0 1.5px 2px rgba(160, 164, 176, 0.22)',
    leftBtnGradient: 'from-[#52555d] via-[#24262b] to-[#0a0b0d]',
    leftBtnBorder: 'border-zinc-500/45',
    rightBtnGradient: 'from-[#52555d] via-[#24262b] to-[#0a0b0d]',
    rightBtnBorder: 'border-zinc-500/45',
    actionBtnGradient: 'from-[#5b5e67] via-[#282a30] to-[#0b0c0e]',
    actionBtnBorder: 'border-zinc-500/50',
    actionAccentBar: 'bg-zinc-300/65 group-hover:bg-zinc-200',
    flipBtnClass: 'border-zinc-500/50 text-zinc-200',
    flipIconClass: 'text-zinc-400',
  },
  deserttitanium: {
    ringClass: 'ring-[2px] ring-[#cbb099]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(206, 175, 148, 0.78) 0%, #241b14 2.6%, #09090b 6.5%, #09090b 93.5%, #241b14 97.4%, rgba(192, 160, 134, 0.78) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.9), inset 2px 0 3px rgba(242, 220, 200, 0.72), inset -2px 0 3px rgba(200, 168, 142, 0.65), inset 0 1.5px 2px rgba(246, 228, 212, 0.44)',
    leftBtnGradient: 'from-[#f0decb] via-[#bfa085] to-[#6e5540]',
    leftBtnBorder: 'border-[#f4e4d5]/65',
    rightBtnGradient: 'from-[#f0decb] via-[#bfa085] to-[#6e5540]',
    rightBtnBorder: 'border-[#f4e4d5]/65',
    actionBtnGradient: 'from-[#f4e4d4] via-[#c7a88e] to-[#745a44]',
    actionBtnBorder: 'border-[#f8eadc]/70',
    actionAccentBar: 'bg-amber-100/75 group-hover:bg-amber-100',
    flipBtnClass: 'border-[#d8bba2]/50 text-[#f6e8db]',
    flipIconClass: 'text-[#dfbda0]',
  },
  naturaltitanium: {
    ringClass: 'ring-[2px] ring-[#b6b2a8]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(188, 184, 174, 0.78) 0%, #1f1e1b 2.6%, #09090b 6.5%, #09090b 93.5%, #1f1e1b 97.4%, rgba(174, 170, 160, 0.78) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.9), inset 2px 0 3px rgba(235, 232, 225, 0.7), inset -2px 0 3px rgba(180, 176, 166, 0.64), inset 0 1.5px 2px rgba(240, 238, 232, 0.42)',
    leftBtnGradient: 'from-[#e5e2da] via-[#a39f95] to-[#57544c]',
    leftBtnBorder: 'border-[#ece9e2]/60',
    rightBtnGradient: 'from-[#e5e2da] via-[#a39f95] to-[#57544c]',
    rightBtnBorder: 'border-[#ece9e2]/60',
    actionBtnGradient: 'from-[#ece9e2] via-[#aba79d] to-[#5d5a52]',
    actionBtnBorder: 'border-[#f2efe8]/65',
    actionAccentBar: 'bg-stone-200/80 group-hover:bg-stone-100',
    flipBtnClass: 'border-stone-300/45 text-stone-100',
    flipIconClass: 'text-stone-300',
  },
  whitetitanium: {
    ringClass: 'ring-[2px] ring-[#e8eaef]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(234, 236, 240, 0.8) 0%, #202226 2.6%, #09090b 6.5%, #09090b 93.5%, #202226 97.4%, rgba(220, 224, 230, 0.8) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.88), inset 2px 0 3px rgba(255, 255, 255, 0.78), inset -2px 0 3px rgba(222, 226, 234, 0.68), inset 0 1.5px 2px rgba(255, 255, 255, 0.5)',
    leftBtnGradient: 'from-[#ffffff] via-[#cfd4dc] to-[#686e78]',
    leftBtnBorder: 'border-white/70',
    rightBtnGradient: 'from-[#ffffff] via-[#cfd4dc] to-[#686e78]',
    rightBtnBorder: 'border-white/70',
    actionBtnGradient: 'from-[#ffffff] via-[#d8dde5] to-[#707680]',
    actionBtnBorder: 'border-white/75',
    actionAccentBar: 'bg-white/85 group-hover:bg-white',
    flipBtnClass: 'border-zinc-200/50 text-white',
    flipIconClass: 'text-zinc-200',
  },
  blacktitanium: {
    ringClass: 'ring-[2px] ring-[#42444a]/90',
    bezelBg:
      'linear-gradient(90deg, rgba(72, 75, 82, 0.84) 0%, #151619 2.6%, #070709 6.5%, #070709 93.5%, #151619 97.4%, rgba(62, 65, 72, 0.84) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.92), inset 2px 0 3px rgba(145, 150, 162, 0.36), inset -2px 0 3px rgba(112, 116, 128, 0.32), inset 0 1.5px 2px rgba(165, 170, 182, 0.22)',
    leftBtnGradient: 'from-[#565962] via-[#27292f] to-[#0b0c0f]',
    leftBtnBorder: 'border-zinc-500/45',
    rightBtnGradient: 'from-[#565962] via-[#27292f] to-[#0b0c0f]',
    rightBtnBorder: 'border-zinc-500/45',
    actionBtnGradient: 'from-[#5f626c] via-[#2c2e35] to-[#0d0e11]',
    actionBtnBorder: 'border-zinc-500/50',
    actionAccentBar: 'bg-zinc-300/65 group-hover:bg-zinc-200',
    flipBtnClass: 'border-zinc-500/50 text-zinc-200',
    flipIconClass: 'text-zinc-400',
  },
  ultramarine: {
    ringClass: 'ring-[2px] ring-[#6d7ff2]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(115, 132, 246, 0.78) 0%, #14193d 2.6%, #08090c 6.5%, #08090c 93.5%, #14193d 97.4%, rgba(92, 108, 232, 0.78) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.9), inset 2px 0 3px rgba(176, 188, 255, 0.66), inset -2px 0 3px rgba(105, 122, 245, 0.64), inset 0 1.5px 2px rgba(196, 206, 255, 0.4)',
    leftBtnGradient: 'from-[#b5c2ff] via-[#5d70ea] to-[#27348f]',
    leftBtnBorder: 'border-[#ccd5ff]/60',
    rightBtnGradient: 'from-[#b5c2ff] via-[#5d70ea] to-[#27348f]',
    rightBtnBorder: 'border-[#ccd5ff]/60',
    actionBtnGradient: 'from-[#c4ceff] via-[#677af0] to-[#2b3896]',
    actionBtnBorder: 'border-[#d6ddff]/65',
    actionAccentBar: 'bg-indigo-100/80 group-hover:bg-indigo-100',
    flipBtnClass: 'border-indigo-400/45 text-indigo-100',
    flipIconClass: 'text-indigo-400',
  },
  teal: {
    ringClass: 'ring-[2px] ring-[#66beb7]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(116, 200, 194, 0.78) 0%, #0d2424 2.6%, #080a0a 6.5%, #080a0a 93.5%, #0d2424 97.4%, rgba(92, 178, 172, 0.78) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.9), inset 2px 0 3px rgba(178, 236, 232, 0.66), inset -2px 0 3px rgba(96, 186, 180, 0.64), inset 0 1.5px 2px rgba(204, 244, 240, 0.4)',
    leftBtnGradient: 'from-[#b8ece7] via-[#4ea9a2] to-[#1a5652]',
    leftBtnBorder: 'border-[#cef2ee]/60',
    rightBtnGradient: 'from-[#b8ece7] via-[#4ea9a2] to-[#1a5652]',
    rightBtnBorder: 'border-[#cef2ee]/60',
    actionBtnGradient: 'from-[#c6f2ed] via-[#56b2ab] to-[#1c5c57]',
    actionBtnBorder: 'border-[#d8f6f2]/65',
    actionAccentBar: 'bg-teal-100/80 group-hover:bg-teal-100',
    flipBtnClass: 'border-teal-400/45 text-teal-100',
    flipIconClass: 'text-teal-300',
  },
  pink: {
    ringClass: 'ring-[2px] ring-[#eb82c5]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(238, 134, 200, 0.78) 0%, #2a1222 2.6%, #09080a 6.5%, #09080a 93.5%, #2a1222 97.4%, rgba(220, 108, 178, 0.78) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.9), inset 2px 0 3px rgba(255, 204, 236, 0.68), inset -2px 0 3px rgba(232, 118, 190, 0.64), inset 0 1.5px 2px rgba(255, 220, 242, 0.4)',
    leftBtnGradient: 'from-[#ffc7ea] via-[#db6cb3] to-[#7a285c]',
    leftBtnBorder: 'border-[#ffd9f0]/60',
    rightBtnGradient: 'from-[#ffc7ea] via-[#db6cb3] to-[#7a285c]',
    rightBtnBorder: 'border-[#ffd9f0]/60',
    actionBtnGradient: 'from-[#ffd4ef] via-[#e274ba] to-[#822c62]',
    actionBtnBorder: 'border-[#ffe2f4]/65',
    actionAccentBar: 'bg-pink-100/80 group-hover:bg-pink-100',
    flipBtnClass: 'border-pink-400/45 text-pink-100',
    flipIconClass: 'text-pink-300',
  },
  white: {
    ringClass: 'ring-[2px] ring-[#eef1f6]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(236, 240, 246, 0.8) 0%, #202328 2.6%, #09090b 6.5%, #09090b 93.5%, #202328 97.4%, rgba(222, 227, 235, 0.8) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.88), inset 2px 0 3px rgba(255, 255, 255, 0.78), inset -2px 0 3px rgba(224, 230, 238, 0.68), inset 0 1.5px 2px rgba(255, 255, 255, 0.5)',
    leftBtnGradient: 'from-[#ffffff] via-[#d0d6e0] to-[#68707c]',
    leftBtnBorder: 'border-white/70',
    rightBtnGradient: 'from-[#ffffff] via-[#d0d6e0] to-[#68707c]',
    rightBtnBorder: 'border-white/70',
    actionBtnGradient: 'from-[#ffffff] via-[#dadfe8] to-[#707885]',
    actionBtnBorder: 'border-white/75',
    actionAccentBar: 'bg-white/85 group-hover:bg-white',
    flipBtnClass: 'border-slate-200/50 text-white',
    flipIconClass: 'text-slate-200',
  },
  black: {
    ringClass: 'ring-[2px] ring-[#36383e]/90',
    bezelBg:
      'linear-gradient(90deg, rgba(58, 60, 67, 0.85) 0%, #141518 2.6%, #070709 6.5%, #070709 93.5%, #141518 97.4%, rgba(50, 52, 58, 0.85) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.92), inset 2px 0 3px rgba(132, 136, 146, 0.34), inset -2px 0 3px rgba(102, 106, 116, 0.3), inset 0 1.5px 2px rgba(152, 156, 166, 0.2)',
    leftBtnGradient: 'from-[#4c4f57] via-[#202226] to-[#08090b]',
    leftBtnBorder: 'border-zinc-500/45',
    rightBtnGradient: 'from-[#4c4f57] via-[#202226] to-[#08090b]',
    rightBtnBorder: 'border-zinc-500/45',
    actionBtnGradient: 'from-[#545760] via-[#24262b] to-[#0a0b0d]',
    actionBtnBorder: 'border-zinc-500/50',
    actionAccentBar: 'bg-zinc-300/65 group-hover:bg-zinc-200',
    flipBtnClass: 'border-zinc-500/50 text-zinc-200',
    flipIconClass: 'text-zinc-400',
  },
  blue: {
    ringClass: 'ring-[2px] ring-[#3b82f6]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(59, 130, 246, 0.78) 0%, #0f1b38 2.6%, #07080b 6.5%, #07080b 93.5%, #0f1b38 97.4%, rgba(37, 99, 235, 0.78) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.9), inset 2px 0 3px rgba(147, 197, 253, 0.5), inset -2px 0 3px rgba(59, 130, 246, 0.5)',
    leftBtnGradient: 'from-[#93c5fd] via-[#3b82f6] to-[#1d4ed8]',
    leftBtnBorder: 'border-blue-300/60',
    rightBtnGradient: 'from-[#93c5fd] via-[#3b82f6] to-[#1d4ed8]',
    rightBtnBorder: 'border-blue-300/60',
    actionBtnGradient: 'from-[#93c5fd] via-[#3b82f6] to-[#1d4ed8]',
    actionBtnBorder: 'border-blue-300/60',
    actionAccentBar: 'bg-blue-100/80',
    flipBtnClass: 'border-blue-400/45 text-blue-100',
    flipIconClass: 'text-blue-400',
  },
  steel: {
    ringClass: 'ring-[2px] ring-[#94a3b8]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(148, 163, 184, 0.78) 0%, #1e293b 2.6%, #08090c 6.5%, #08090c 93.5%, #1e293b 97.4%, rgba(100, 116, 139, 0.78) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.9), inset 2px 0 3px rgba(226, 232, 240, 0.55), inset -2px 0 3px rgba(148, 163, 184, 0.5)',
    leftBtnGradient: 'from-[#e2e8f0] via-[#64748b] to-[#334155]',
    leftBtnBorder: 'border-slate-300/55',
    rightBtnGradient: 'from-[#e2e8f0] via-[#64748b] to-[#334155]',
    rightBtnBorder: 'border-slate-300/55',
    actionBtnGradient: 'from-[#e2e8f0] via-[#64748b] to-[#334155]',
    actionBtnBorder: 'border-slate-300/55',
    actionAccentBar: 'bg-slate-200/80',
    flipBtnClass: 'border-slate-400/45 text-slate-100',
    flipIconClass: 'text-slate-300',
  },
  darkred: {
    ringClass: 'ring-[2px] ring-[#dc2626]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(185, 28, 28, 0.78) 0%, #2a0a0a 2.6%, #080708 6.5%, #080708 93.5%, #2a0a0a 97.4%, rgba(153, 27, 27, 0.78) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.92), inset 2px 0 3px rgba(252, 165, 165, 0.42), inset -2px 0 3px rgba(185, 28, 28, 0.42)',
    leftBtnGradient: 'from-[#f87171] via-[#991b1b] to-[#450a0a]',
    leftBtnBorder: 'border-red-300/45',
    rightBtnGradient: 'from-[#f87171] via-[#991b1b] to-[#450a0a]',
    rightBtnBorder: 'border-red-300/45',
    actionBtnGradient: 'from-[#f87171] via-[#991b1b] to-[#450a0a]',
    actionBtnBorder: 'border-red-300/45',
    actionAccentBar: 'bg-red-200/75',
    flipBtnClass: 'border-red-400/45 text-red-100',
    flipIconClass: 'text-red-400',
  },
  navyblue: {
    ringClass: 'ring-[2px] ring-[#3b5998]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(59, 89, 152, 0.78) 0%, #0d162c 2.6%, #07080a 6.5%, #07080a 93.5%, #0d162c 97.4%, rgba(30, 50, 92, 0.78) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.92), inset 2px 0 3px rgba(147, 197, 253, 0.36), inset -2px 0 3px rgba(59, 89, 152, 0.36)',
    leftBtnGradient: 'from-[#60a5fa] via-[#1e325c] to-[#0c1730]',
    leftBtnBorder: 'border-blue-300/45',
    rightBtnGradient: 'from-[#60a5fa] via-[#1e325c] to-[#0c1730]',
    rightBtnBorder: 'border-blue-300/45',
    actionBtnGradient: 'from-[#60a5fa] via-[#1e325c] to-[#0c1730]',
    actionBtnBorder: 'border-blue-300/45',
    actionAccentBar: 'bg-blue-200/70',
    flipBtnClass: 'border-blue-400/45 text-blue-100',
    flipIconClass: 'text-blue-400',
  },
  ash: {
    ringClass: 'ring-[2px] ring-[#9ca3af]/85',
    bezelBg:
      'linear-gradient(90deg, rgba(156, 163, 175, 0.78) 0%, #1f2937 2.6%, #08090b 6.5%, #08090b 93.5%, #1f2937 97.4%, rgba(107, 114, 128, 0.78) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.88), inset 2px 0 3px rgba(229, 231, 235, 0.58), inset -2px 0 3px rgba(156, 163, 175, 0.5)',
    leftBtnGradient: 'from-[#e5e7eb] via-[#9ca3af] to-[#4b5563]',
    leftBtnBorder: 'border-zinc-300/55',
    rightBtnGradient: 'from-[#e5e7eb] via-[#9ca3af] to-[#4b5563]',
    rightBtnBorder: 'border-zinc-300/55',
    actionBtnGradient: 'from-[#e5e7eb] via-[#9ca3af] to-[#4b5563]',
    actionBtnBorder: 'border-zinc-300/55',
    actionAccentBar: 'bg-zinc-200/80',
    flipBtnClass: 'border-zinc-400/45 text-zinc-100',
    flipIconClass: 'text-zinc-300',
  },
  glacier: {
    ringClass: 'ring-[2px] ring-[#abc3da]/90',
    bezelBg:
      'linear-gradient(90deg, rgba(171, 195, 218, 0.85) 0%, #374657 2.6%, #0b0e12 6.5%, #0b0e12 93.5%, #374657 97.4%, rgba(145, 170, 196, 0.82) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.88), inset 2px 0 3px rgba(235, 246, 255, 0.72), inset -2px 0 3px rgba(155, 180, 206, 0.55)',
    leftBtnGradient: 'from-[#e5f0fa] via-[#a3bcd5] to-[#6a839c]',
    leftBtnBorder: 'border-sky-200/60',
    rightBtnGradient: 'from-[#e5f0fa] via-[#a3bcd5] to-[#6a839c]',
    rightBtnBorder: 'border-sky-200/60',
    actionBtnGradient: 'from-[#e5f0fa] via-[#a3bcd5] to-[#6a839c]',
    actionBtnBorder: 'border-sky-200/60',
    actionAccentBar: 'bg-sky-100/80',
    flipBtnClass: 'border-sky-200/50 text-sky-100',
    flipIconClass: 'text-sky-200',
  },
  burgundy: {
    ringClass: 'ring-[2px] ring-[#783152]/90',
    bezelBg:
      'linear-gradient(90deg, rgba(120, 49, 82, 0.88) 0%, #2a101c 2.6%, #090407 6.5%, #090407 93.5%, #2a101c 97.4%, rgba(92, 34, 62, 0.85) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.92), inset 2px 0 3px rgba(220, 146, 180, 0.45), inset -2px 0 3px rgba(120, 48, 82, 0.5)',
    leftBtnGradient: 'from-[#a65479] via-[#632441] to-[#341020]',
    leftBtnBorder: 'border-rose-300/45',
    rightBtnGradient: 'from-[#a65479] via-[#632441] to-[#341020]',
    rightBtnBorder: 'border-rose-300/45',
    actionBtnGradient: 'from-[#a65479] via-[#632441] to-[#341020]',
    actionBtnBorder: 'border-rose-300/45',
    actionAccentBar: 'bg-rose-200/70',
    flipBtnClass: 'border-rose-400/45 text-rose-100',
    flipIconClass: 'text-rose-300',
  },
  lavender: {
    ringClass: 'ring-[2px] ring-[#c4b8d6]/90',
    bezelBg:
      'linear-gradient(90deg, #d7cee4 0%, #5e556e 2.6%, #08080a 6.5%, #08080a 93.5%, #5e556e 97.4%, #c4b8d6 100%)',
    bezelShadow: '0 0 70px rgba(0,0,0,0.8), inset 2px 0 3px rgba(255,255,255,0.65)',
    leftBtnGradient: 'from-[#ece6f5] via-[#bfb2d3] to-[#8f80a8]',
    leftBtnBorder: 'border-purple-200/60',
    rightBtnGradient: 'from-[#ece6f5] via-[#bfb2d3] to-[#8f80a8]',
    rightBtnBorder: 'border-purple-200/60',
    actionBtnGradient: 'from-[#ece6f5] via-[#bfb2d3] to-[#8f80a8]',
    actionBtnBorder: 'border-purple-200/60',
    actionAccentBar: 'bg-purple-100/80',
    flipBtnClass: 'border-purple-300/45 text-purple-100',
    flipIconClass: 'text-purple-200',
  },
  graphite: {
    ringClass: 'ring-[2px] ring-[#4b525d]/90',
    bezelBg:
      'linear-gradient(90deg, #525965 0%, #1d2026 2.6%, #060708 6.5%, #060708 93.5%, #1d2026 97.4%, #3d434d 100%)',
    bezelShadow: '0 0 75px rgba(0,0,0,0.9), inset 2px 0 3px rgba(180,190,205,0.28)',
    leftBtnGradient: 'from-[#68707d] via-[#414752] to-[#23272e]',
    leftBtnBorder: 'border-slate-400/45',
    rightBtnGradient: 'from-[#68707d] via-[#414752] to-[#23272e]',
    rightBtnBorder: 'border-slate-400/45',
    actionBtnGradient: 'from-[#68707d] via-[#414752] to-[#23272e]',
    actionBtnBorder: 'border-slate-400/45',
    actionAccentBar: 'bg-slate-300/65',
    flipBtnClass: 'border-slate-400/45 text-slate-100',
    flipIconClass: 'text-slate-300',
  },
  cream: {
    ringClass: 'ring-[2px] ring-[#e5e2d9]/90',
    bezelBg:
      'linear-gradient(90deg, #fbfaf6 0%, #8d8a81 2.6%, #090909 6.5%, #090909 93.5%, #8d8a81 97.4%, #e5e2d9 100%)',
    bezelShadow: '0 0 70px rgba(0,0,0,0.78), inset 2px 0 3px rgba(255,255,255,0.85)',
    leftBtnGradient: 'from-[#ffffff] via-[#e6e3db] to-[#c4c0b6]',
    leftBtnBorder: 'border-stone-200/70',
    rightBtnGradient: 'from-[#ffffff] via-[#e6e3db] to-[#c4c0b6]',
    rightBtnBorder: 'border-stone-200/70',
    actionBtnGradient: 'from-[#ffffff] via-[#e6e3db] to-[#c4c0b6]',
    actionBtnBorder: 'border-stone-200/70',
    actionAccentBar: 'bg-white/90',
    flipBtnClass: 'border-stone-300/55 text-stone-100',
    flipIconClass: 'text-stone-200',
  },
  pistachio: {
    ringClass: 'ring-[2px] ring-[#c1d1cd]/90',
    bezelBg:
      'linear-gradient(90deg, #d7e2df 0%, #5c6c68 2.6%, #080a09 6.5%, #080a09 93.5%, #5c6c68 97.4%, #b5c7c2 100%)',
    bezelShadow: '0 0 70px rgba(0,0,0,0.8), inset 2px 0 3px rgba(242,250,248,0.68)',
    leftBtnGradient: 'from-[#e7efed] via-[#bccbc7] to-[#8fa39e]',
    leftBtnBorder: 'border-emerald-200/55',
    rightBtnGradient: 'from-[#e7efed] via-[#bccbc7] to-[#8fa39e]',
    rightBtnBorder: 'border-emerald-200/55',
    actionBtnGradient: 'from-[#e7efed] via-[#bccbc7] to-[#8fa39e]',
    actionBtnBorder: 'border-emerald-200/55',
    actionAccentBar: 'bg-emerald-100/80',
    flipBtnClass: 'border-emerald-200/50 text-emerald-100',
    flipIconClass: 'text-emerald-200',
  },
  gold: {
    ringClass: 'ring-[2px] ring-[#dfc590]/88',
    bezelBg:
      'linear-gradient(90deg, rgba(235, 210, 152, 0.8) 0%, #241e10 2.6%, #09090b 6.5%, #09090b 93.5%, #241e10 97.4%, rgba(212, 184, 124, 0.8) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.88), inset 2px 0 3px rgba(255, 245, 214, 0.72), inset -2px 0 3px rgba(212, 184, 124, 0.65), inset 0 1.5px 2px rgba(255, 248, 224, 0.44)',
    leftBtnGradient: 'from-[#fff6de] via-[#cfb173] to-[#7a6232]',
    leftBtnBorder: 'border-[#faeac0]/65',
    rightBtnGradient: 'from-[#fff6de] via-[#cfb173] to-[#7a6232]',
    rightBtnBorder: 'border-[#faeac0]/65',
    actionBtnGradient: 'from-[#fff8e6] via-[#d8ba7c] to-[#826938]',
    actionBtnBorder: 'border-[#fff0c4]/70',
    actionAccentBar: 'bg-amber-100/80 group-hover:bg-amber-100',
    flipBtnClass: 'border-amber-200/45 text-amber-50',
    flipIconClass: 'text-amber-300',
  },
  pacificblue: {
    ringClass: 'ring-[2px] ring-[#4b6c84]/90',
    bezelBg:
      'linear-gradient(90deg, rgba(75, 108, 132, 0.82) 0%, #0e1922 2.6%, #07080a 6.5%, #07080a 93.5%, #0e1922 97.4%, rgba(56, 86, 108, 0.82) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.92), inset 2px 0 3px rgba(132, 174, 204, 0.56), inset -2px 0 3px rgba(68, 106, 134, 0.52), inset 0 1.5px 2px rgba(162, 198, 224, 0.3)',
    leftBtnGradient: 'from-[#7da1ba] via-[#3c617a] to-[#1a3142]',
    leftBtnBorder: 'border-[#9ec2db]/55',
    rightBtnGradient: 'from-[#7da1ba] via-[#3c617a] to-[#1a3142]',
    rightBtnBorder: 'border-[#9ec2db]/55',
    actionBtnGradient: 'from-[#88abc4] via-[#416882] to-[#1d3648]',
    actionBtnBorder: 'border-[#add0e8]/60',
    actionAccentBar: 'bg-sky-100/75 group-hover:bg-sky-100',
    flipBtnClass: 'border-sky-300/40 text-sky-100',
    flipIconClass: 'text-sky-300',
  },
  sierrablue: {
    ringClass: 'ring-[2px] ring-[#a8c2d8]/88',
    bezelBg:
      'linear-gradient(90deg, rgba(168, 194, 216, 0.82) 0%, #16202a 2.6%, #08090b 6.5%, #08090b 93.5%, #16202a 97.4%, rgba(148, 176, 200, 0.82) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.88), inset 2px 0 3px rgba(224, 238, 250, 0.7), inset -2px 0 3px rgba(154, 180, 204, 0.62), inset 0 1.5px 2px rgba(236, 246, 255, 0.4)',
    leftBtnGradient: 'from-[#e4eef7] via-[#9ab4cc] to-[#566e85]',
    leftBtnBorder: 'border-[#e8f2fa]/65',
    rightBtnGradient: 'from-[#e4eef7] via-[#9ab4cc] to-[#566e85]',
    rightBtnBorder: 'border-[#e8f2fa]/65',
    actionBtnGradient: 'from-[#edf5fb] via-[#a3bdd4] to-[#5d7790]',
    actionBtnBorder: 'border-white/70',
    actionAccentBar: 'bg-sky-50/85 group-hover:bg-white',
    flipBtnClass: 'border-sky-200/50 text-sky-50',
    flipIconClass: 'text-sky-200',
  },
  alpinegreen: {
    ringClass: 'ring-[2px] ring-[#687d6c]/90',
    bezelBg:
      'linear-gradient(90deg, rgba(104, 125, 108, 0.82) 0%, #121c14 2.6%, #070807 6.5%, #070807 93.5%, #121c14 97.4%, rgba(84, 104, 88, 0.82) 100%)',
    bezelShadow:
      '0 0 85px rgba(0,0,0,0.92), inset 2px 0 3px rgba(162, 188, 166, 0.48), inset -2px 0 3px rgba(90, 114, 94, 0.44), inset 0 1.5px 2px rgba(178, 204, 182, 0.28)',
    leftBtnGradient: 'from-[#9ab09e] via-[#566e5a] to-[#2c3c2f]',
    leftBtnBorder: 'border-[#b6cab9]/50',
    rightBtnGradient: 'from-[#9ab09e] via-[#566e5a] to-[#2c3c2f]',
    rightBtnBorder: 'border-[#b6cab9]/50',
    actionBtnGradient: 'from-[#a5baa8] via-[#5d7662] to-[#314335]',
    actionBtnBorder: 'border-[#c4d6c7]/55',
    actionAccentBar: 'bg-emerald-100/70 group-hover:bg-emerald-100',
    flipBtnClass: 'border-emerald-300/40 text-emerald-100',
    flipIconClass: 'text-emerald-300',
  },
};

type PasscodeFormat = '4-digit' | '6-digit' | 'custom-numeric' | 'custom-alphanumeric';

const IOS_GPU_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function formatSimClockTime(ms: number): string {
  const simDate = new Date(ms);
  const hrs = simDate.getHours();
  const displayHrs = hrs % 12 || 12;
  const mins = simDate.getMinutes().toString().padStart(2, '0');
  return `${displayHrs}:${mins}`;
}

function formatSimLockDate(ms: number): string {
  return new Date(ms).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Isolated memoized Status Bar Clock — ticks independently so DeviceFrame and
 * the active app NEVER re-render every second. Only updates DOM when H:MM changes.
 */
const StatusBarClock = React.memo(function StatusBarClock() {
  const [timeStr, setTimeStr] = useState<string>(() => formatSimClockTime(getSimulatedTime()));

  useEffect(() => {
    const sync = () => {
      const next = formatSimClockTime(getSimulatedTime());
      setTimeStr((prev) => (prev === next ? prev : next));
    };
    sync();
    const timer = setInterval(sync, 1000);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, sync);
    };
  }, []);

  return <span>{timeStr}</span>;
});

/**
 * Isolated memoized Lock Screen Date & Hero Clock — mounts only while locked.
 */
const LockScreenClockAndDate = React.memo(function LockScreenClockAndDate() {
  const [display, setDisplay] = useState(() => {
    const now = getSimulatedTime();
    return {
      dateStr: formatSimLockDate(now),
      timeStr: formatSimClockTime(now),
    };
  });

  useEffect(() => {
    const sync = () => {
      const now = getSimulatedTime();
      const nextDate = formatSimLockDate(now);
      const nextTime = formatSimClockTime(now);
      setDisplay((prev) =>
        prev.dateStr === nextDate && prev.timeStr === nextTime
          ? prev
          : { dateStr: nextDate, timeStr: nextTime }
      );
    };
    sync();
    const timer = setInterval(sync, 1000);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, sync);
    };
  }, []);

  return (
    <div className="relative z-10 flex flex-col items-center text-center mt-5 shrink-0 select-none">
      <p className="text-base font-semibold tracking-tight text-white/90 drop-shadow">
        {display.dateStr}
      </p>
      <h1 className="text-[76px] font-bold leading-none tracking-tight text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.35)] tabular-nums mt-1">
        {display.timeStr}
      </h1>
    </div>
  );
});

/**
 * Isolated memoized Lock Screen notification relative timestamp.
 */
const LockScreenRelativeTime = React.memo(function LockScreenRelativeTime({
  createdAt,
  fallback,
}: {
  createdAt?: number;
  fallback?: string;
}) {
  const [label, setLabel] = useState<string>(() =>
    formatRelativeNotificationTime(createdAt, getSimulatedTime(), fallback)
  );

  useEffect(() => {
    const sync = () => {
      const next = formatRelativeNotificationTime(createdAt, getSimulatedTime(), fallback);
      setLabel((prev) => (prev === next ? prev : next));
    };
    sync();
    const timer = setInterval(sync, 15000);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, sync);
    };
  }, [createdAt, fallback]);

  return (
    <span className="text-[10.5px] font-medium text-white/70 shrink-0 tabular-nums">
      {label}
    </span>
  );
});

interface DeviceFrameProps {
  children: React.ReactNode;
  activeApp: string | null;
  onHomeClick: () => void;
  onHomeLongPress: () => void;
  onUnlock?: () => void;
  wallpaper: string;
  activeSong: Song | null;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  globalNotification: { title: string; body: string } | null;
  onClearNotification: () => void;
  onLaunchApp?: (appId: string) => void;
  songs?: Song[];
  setActiveSong?: (song: Song) => void;
  setPlaybackSeconds?: (sec: number) => void;
}

export const DeviceFrame: React.FC<DeviceFrameProps> = ({
  children,
  activeApp,
  onHomeClick,
  onHomeLongPress,
  onUnlock,
  wallpaper,
  activeSong,
  isPlaying,
  setIsPlaying,
  globalNotification,
  onClearNotification,
  onLaunchApp,
  songs,
  setActiveSong,
  setPlaybackSeconds
}) => {
  const [islandState, setIslandState] = useState<
    | 'standard'
    | 'expanded-music'
    | 'expanded-alert'
    | 'expanded-notification'
    | 'expanded-delivery'
    | 'expanded-silent'
    | 'expanded-ring'
    | 'expanded-screenshot'
    | 'expanded-charging'
    | 'expanded-flashlight'
    | 'recording'
    | 'faceid-scanning'
    | 'faceid-success'
  >('standard');
  const [activeDelivery, setActiveDelivery] = useState<any | null>(null);
  const [activeIslandNotif, setActiveIslandNotif] = useState<{ id: string; title: string; body: string } | null>(null);
  const islandNotifTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isShowingBack, setIsShowingBack] = useState(false);
  const [use3DFlipStage, setUse3DFlipStage] = useState(false);

  useEffect(() => {
    if (isShowingBack) {
      setUse3DFlipStage(true);
      return;
    }
    const timer = setTimeout(() => {
      setUse3DFlipStage(false);
    }, 920);
    return () => clearTimeout(timer);
  }, [isShowingBack]);

  useEffect(() => {
    const handleToggleBack = (e: Event) => {
      const ce = e as CustomEvent<{ showBack?: boolean }>;
      setUse3DFlipStage(true);
      if (ce.detail && typeof ce.detail.showBack === 'boolean') {
        setIsShowingBack(ce.detail.showBack);
      } else {
        setIsShowingBack((prev) => !prev);
      }
    };
    window.addEventListener('ios_toggle_phone_back', handleToggleBack);
    return () => window.removeEventListener('ios_toggle_phone_back', handleToggleBack);
  }, []);

  // Power, Lock Screen & Hardware Mute States
  const [screenMode, setScreenMode] = useState<'unlocked' | 'off' | 'locked'>('unlocked');
  const screenModeRef = useRef(screenMode);
  useEffect(() => {
    screenModeRef.current = screenMode;
  }, [screenMode]);
  const [isMuted, setIsMuted] = useState<boolean>(() => localStorage.getItem('ios_is_muted') === 'true');
  const [lockNotifications, setLockNotifications] = useState<SystemNotification[]>(() => readSystemNotifications());
  const [failedIconIds, setFailedIconIds] = useState<Record<string, boolean>>({});
  const [pressingNotifId, setPressingNotifId] = useState<string | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activePressIdRef = useRef<string | null>(null);
  const pressStartCoordsRef = useRef<{ x: number; y: number } | null>(null);

  // Security / Passcode States synced with Settings via localStorage
  const readSecurityConfig = () => {
    const rawFaceId = localStorage.getItem('faceIdEnabled') ?? localStorage.getItem('ios_face_id_enabled');
    const faceId = rawFaceId !== 'false';
    const enabled = localStorage.getItem('ios_passcode_enabled') === 'true';
    const rawType = localStorage.getItem('ios_passcode_type');
    const type: PasscodeFormat =
      rawType === '4-digit' || rawType === '6-digit' || rawType === 'custom-numeric' || rawType === 'custom-alphanumeric'
        ? rawType
        : '4-digit';
    const pin = localStorage.getItem('ios_passcode_pin') || '';
    return { faceId, enabled, type, pin };
  };

  const [securityConfig, setSecurityConfig] = useState(readSecurityConfig);
  const [showPasscodeOnLock, setShowPasscodeOnLock] = useState(false);
  const pendingActionAppIdRef = useRef<string | null>(null);
  const [enteredPasscode, setEnteredPasscode] = useState('');
  const [showEnteredAlpha, setShowEnteredAlpha] = useState(false);
  const [passcodeErrorMsg, setPasscodeErrorMsg] = useState('');
  const [passcodeShakeKey, setPasscodeShakeKey] = useState(0);

  // Timers for hardware Mute and Face ID / Face Unlock flow
  const muteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const faceIdStageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const faceIdUnlockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [androidFaceScanning, setAndroidFaceScanning] = useState(false);

  const clearFaceIdTimers = () => {
    setAndroidFaceScanning(false);
    if (faceIdStageTimerRef.current) {
      clearTimeout(faceIdStageTimerRef.current);
      faceIdStageTimerRef.current = null;
    }
    if (faceIdUnlockTimerRef.current) {
      clearTimeout(faceIdUnlockTimerRef.current);
      faceIdUnlockTimerRef.current = null;
    }
  };

  useEffect(() => {
    const syncSecurity = () => {
      setSecurityConfig(readSecurityConfig());
    };
    const syncMute = () => {
      setIsMuted(localStorage.getItem('ios_is_muted') === 'true');
    };
    window.addEventListener('ios_security_updated', syncSecurity);
    window.addEventListener('ios_mute_updated', syncMute);
    window.addEventListener('storage', syncSecurity);
    window.addEventListener('storage', syncMute);
    return () => {
      window.removeEventListener('ios_security_updated', syncSecurity);
      window.removeEventListener('ios_mute_updated', syncMute);
      window.removeEventListener('storage', syncSecurity);
      window.removeEventListener('storage', syncMute);
      clearFaceIdTimers();
      if (muteTimerRef.current) clearTimeout(muteTimerRef.current);
      if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    };
  }, []);

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    activePressIdRef.current = null;
    pressStartCoordsRef.current = null;
    setPressingNotifId(null);
  };

  const startLongPress = (notifId: string, clientX?: number, clientY?: number) => {
    if (activePressIdRef.current === notifId && longPressTimerRef.current) return;
    clearLongPressTimer();
    activePressIdRef.current = notifId;
    if (typeof clientX === 'number' && typeof clientY === 'number') {
      pressStartCoordsRef.current = { x: clientX, y: clientY };
    }
    setPressingNotifId(notifId);
    longPressTimerRef.current = setTimeout(() => {
      const updated = removeSystemNotificationById(notifId);
      setLockNotifications(updated);
      longPressTimerRef.current = null;
      activePressIdRef.current = null;
      pressStartCoordsRef.current = null;
      setPressingNotifId(null);
    }, 3000);
  };

  useEffect(() => {
    const syncNotifications = () => {
      setLockNotifications(readSystemNotifications());
    };
    syncNotifications();
    window.addEventListener('system_notifications_updated', syncNotifications);
    window.addEventListener('storage', syncNotifications);
    return () => {
      window.removeEventListener('system_notifications_updated', syncNotifications);
      window.removeEventListener('storage', syncNotifications);
    };
  }, []);

  useEffect(() => {
    if (screenMode === 'locked') {
      setLockNotifications(readSystemNotifications());
    } else {
      clearLongPressTimer();
    }
  }, [screenMode, showPasscodeOnLock]);

  // Centralized Connectivity State (Wi-Fi, Bluetooth, Cellular, Airplane Mode)
  const { connectivity } = useConnectivityState();
  const { wifi, cellular, bluetooth, airplaneMode } = connectivity;

  const [btcgoTheme, setBtcgoTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('btcgo_theme') === 'light' ? 'light' : 'dark'));
  const [waTheme, setWaTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('wa_theme') === 'light' ? 'light' : 'dark'));
  const [xTheme, setXTheme] = useState<'black' | 'white'>(() => (localStorage.getItem('xTheme') === 'white' ? 'white' : 'black'));
  const [fbTheme, setFbTheme] = useState<'light' | 'dark'>(() => (localStorage.getItem('fbTheme') === 'dark' ? 'dark' : 'light'));

  useEffect(() => {
    const handleBtcgoTheme = (e: Event) => {
      const ce = e as CustomEvent<{ theme: 'dark' | 'light' }>;
      if (ce.detail?.theme) setBtcgoTheme(ce.detail.theme);
    };
    const handleWaTheme = (e: Event) => {
      const ce = e as CustomEvent<{ theme: 'dark' | 'light' }>;
      if (ce.detail?.theme) setWaTheme(ce.detail.theme);
    };
    const handleXTheme = (e: Event) => {
      const ce = e as CustomEvent<{ theme: 'black' | 'white' }>;
      if (ce.detail?.theme) setXTheme(ce.detail.theme);
      else setXTheme(localStorage.getItem('xTheme') === 'white' ? 'white' : 'black');
    };
    const handleFbTheme = (e: Event) => {
      const ce = e as CustomEvent<{ theme: 'light' | 'dark' }>;
      if (ce.detail?.theme) setFbTheme(ce.detail.theme);
      else setFbTheme(localStorage.getItem('fbTheme') === 'dark' ? 'dark' : 'light');
    };
    window.addEventListener('btcgo_theme_changed', handleBtcgoTheme);
    window.addEventListener('whatsapp_theme_changed', handleWaTheme);
    window.addEventListener('x_theme_changed', handleXTheme);
    window.addEventListener('facebook_theme_changed', handleFbTheme);
    return () => {
      window.removeEventListener('btcgo_theme_changed', handleBtcgoTheme);
      window.removeEventListener('whatsapp_theme_changed', handleWaTheme);
      window.removeEventListener('x_theme_changed', handleXTheme);
      window.removeEventListener('facebook_theme_changed', handleFbTheme);
    };
  }, []);

  // iOS fluctuating cellular signal strength (mostly 4 bars, occasionally dips to 3, 2, or 1)
  const [iosSignalBars, setIosSignalBars] = useState<1 | 2 | 3 | 4>(4);
  useEffect(() => {
    const id = window.setInterval(() => {
      const r = Math.random();
      if (r < 0.64) setIosSignalBars(4);
      else if (r < 0.84) setIosSignalBars(3);
      else if (r < 0.94) setIosSignalBars(2);
      else setIosSignalBars(1);
    }, 6500);
    return () => window.clearInterval(id);
  }, []);

  // Control Center, Brightness Overlay, Screenshot & Screen Recording states
  const [isControlCenterOpen, setIsControlCenterOpen] = useState(false);
  const [screenBrightness, setScreenBrightness] = useState(() => {
    const saved = localStorage.getItem('cc_brightness');
    return saved ? parseInt(saved, 10) : 100;
  });

  const screenContainerRef = useRef<HTMLDivElement | null>(null);
  const [isFlashVisible, setIsFlashVisible] = useState(false);
  const [screenshotThumbUrl, setScreenshotThumbUrl] = useState<string | null>(null);
  const screenshotThumbUrlRef = useRef<string | null>(null);
  const thumbTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mediaNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const screenshotIslandTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isCapturingRef = useRef(false);

  const revokeThumbnailUrl = () => {
    if (screenshotThumbUrlRef.current) {
      URL.revokeObjectURL(screenshotThumbUrlRef.current);
      screenshotThumbUrlRef.current = null;
    }
  };

  const [isScreenRecording, setIsScreenRecording] = useState(false);
  const isScreenRecordingRef = useRef(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);
  const syntheticRecorderRef = useRef<SyntheticScreenRecorderHandle | null>(null);
  const recordingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Hardware button chord & status-bar gesture refs
  const isMuteHeldRef = useRef(false);
  const isPowerHeldRef = useRef(false);
  const comboTriggeredRef = useRef(false);
  const lastMuteClickRef = useRef<{ time: number; prevMuted: boolean } | null>(null);
  const lastPowerClickRef = useRef<{ time: number; prevScreenMode: 'unlocked' | 'off' | 'locked' } | null>(null);
  const statusTimePointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const statusTimeSwipedRef = useRef(false);

  useEffect(() => {
    const handleBrightness = (e: Event) => {
      const customEvent = e as CustomEvent<{ brightness: number }>;
      if (customEvent.detail && typeof customEvent.detail.brightness === 'number') {
        setScreenBrightness(customEvent.detail.brightness);
      }
    };
    window.addEventListener('cc_brightness_change', handleBrightness);
    return () => window.removeEventListener('cc_brightness_change', handleBrightness);
  }, []);

  // Persistent Battery & Charging State
  const { battery } = useBatteryState();
  const chargingIslandTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasInitiallyChargingRef = useRef(battery.isCharging);
  const [hasInteractedCharging, setHasInteractedCharging] = useState(false);

  // Hardware Profile (Android / Samsung Z Fold 8 / iPhone), Chassis Color & Action Button Config
  const {
    deviceModel,
    isAndroid,
    isGenericAndroid,
    isSamsungZFold8,
    isIPhone18Pro,
    isIPhone12Pro,
    isIPhone13Pro,
    isIPhone17Pro,
    foldUnfolded,
    foldActiveScreen,
    foldWallpaper1,
    foldWallpaper2,
    actionButtonConfig,
    chassisColor,
    androidPhoneName,
    androidCameraType,
    androidInterfaceType,
    androidHasSideFingerprint,
    fingerprintEnabled,
    hasFingerprintHardware,
  } = useHardwareState();
  const isNotchIPhone = isIPhone12Pro || isIPhone13Pro;
  const [instantUnlockActive, setInstantUnlockActive] = useState(false);
  const [lockedPendingAppId, setLockedPendingAppId] = useState<'settings' | 'calculator' | null>(null);
  const fingerprintUnlockedThisPressRef = useRef(false);
  const isModernShell = deviceModel !== 'standard';
  const sideFinish = FRONT_SIDE_FINISH_STYLES[chassisColor] || FRONT_SIDE_FINISH_STYLES.orange;

  // Dual-screen wallpaper resolution for Samsung Z Fold 8 + exclusive wallpaper clamp for iPhone 12 Pro / 13 Pro
  const exclusiveModelWallpapers = isNotchIPhone ? getWallpapersForDevice(deviceModel) : null;
  const effectiveWallpaper = isSamsungZFold8
    ? foldUnfolded || foldActiveScreen === 1
      ? foldWallpaper1 || wallpaper
      : foldWallpaper2 || wallpaper
    : exclusiveModelWallpapers && exclusiveModelWallpapers.length > 0
      ? exclusiveModelWallpapers.some((w) => w.value === wallpaper)
        ? wallpaper
        : exclusiveModelWallpapers[0].value
      : wallpaper;

  // Smooth fold/unfold black-screen-emerge animation for Samsung Z Fold 8
  const prevFoldStateRef = useRef(foldUnfolded);
  const [foldBlackout, setFoldBlackout] = useState(false);
  useEffect(() => {
    if (!isSamsungZFold8) {
      prevFoldStateRef.current = foldUnfolded;
      setFoldBlackout(false);
      return;
    }
    if (prevFoldStateRef.current !== foldUnfolded) {
      prevFoldStateRef.current = foldUnfolded;
      setFoldBlackout(true);
      const t = setTimeout(() => {
        setFoldBlackout(false);
      }, 520);
      return () => clearTimeout(t);
    }
  }, [foldUnfolded, isSamsungZFold8]);
  const [isFlashlightOn, setIsFlashlightOn] = useState<boolean>(
    () => localStorage.getItem(FLASHLIGHT_STORAGE_KEY) === 'true'
  );
  const flashlightIslandTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const syncFlashlight = (e: Event) => {
      const ce = e as CustomEvent<{ flashlight?: boolean }>;
      if (ce.detail && typeof ce.detail.flashlight === 'boolean') {
        setIsFlashlightOn(ce.detail.flashlight);
      } else {
        setIsFlashlightOn(localStorage.getItem(FLASHLIGHT_STORAGE_KEY) === 'true');
      }
    };
    window.addEventListener(FLASHLIGHT_UPDATED_EVENT, syncFlashlight);
    return () => window.removeEventListener(FLASHLIGHT_UPDATED_EVENT, syncFlashlight);
  }, []);

  useEffect(() => {
    const handleChargingStarted = () => {
      setHasInteractedCharging(true);
      if (screenModeRef.current === 'off') return;
      if (chargingIslandTimerRef.current) {
        clearTimeout(chargingIslandTimerRef.current);
      }
      setIslandState('expanded-charging');
      chargingIslandTimerRef.current = setTimeout(() => {
        setIslandState((prev) =>
          prev === 'expanded-charging'
            ? isScreenRecordingRef.current
              ? 'recording'
              : 'standard'
            : prev
        );
        chargingIslandTimerRef.current = null;
      }, 3000);
    };

    window.addEventListener(CHARGING_STARTED_EVENT, handleChargingStarted);
    return () => {
      window.removeEventListener(CHARGING_STARTED_EVENT, handleChargingStarted);
    };
  }, []);

  useEffect(() => {
    if (!battery.isCharging) {
      if (chargingIslandTimerRef.current) {
        clearTimeout(chargingIslandTimerRef.current);
        chargingIslandTimerRef.current = null;
      }
      setIslandState((prev) =>
        prev === 'expanded-charging'
          ? isScreenRecordingRef.current
            ? 'recording'
            : 'standard'
          : prev
      );
    }
  }, [battery.isCharging]);

  useEffect(() => {
    return () => {
      if (thumbTimerRef.current) clearTimeout(thumbTimerRef.current);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      if (mediaNoticeTimerRef.current) clearTimeout(mediaNoticeTimerRef.current);
      if (screenshotIslandTimerRef.current) clearTimeout(screenshotIslandTimerRef.current);
      if (chargingIslandTimerRef.current) clearTimeout(chargingIslandTimerRef.current);
      if (flashlightIslandTimerRef.current) clearTimeout(flashlightIslandTimerRef.current);
      if (islandNotifTimerRef.current) clearTimeout(islandNotifTimerRef.current);
      if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current);
      if ((window as any)._homeTimer) {
        clearTimeout((window as any)._homeTimer);
      }
      revokeThumbnailUrl();
      if (syntheticRecorderRef.current) {
        syntheticRecorderRef.current.cleanup();
        syntheticRecorderRef.current = null;
      }
    };
  }, []);

  const getNotificationType = (title: string = '') => {
    const t = (title || '').toLowerCase();
    if (t.includes('whatsapp')) {
      return {
        appName: title || 'WhatsApp',
        color: '#25D366',
        symbol: 'WA',
        circleClass: 'bg-[#25D366] text-white font-extrabold border border-emerald-300/30',
      };
    }
    if (
      t === 'x' ||
      t.startsWith('x ') ||
      t.includes('x chats') ||
      t.includes('x ads') ||
      t.includes('x notifications') ||
      t.includes('x subscriptions')
    ) {
      return {
        appName: title || 'X',
        color: '#1D9BF0',
        symbol: '𝕏',
        circleClass: 'bg-zinc-900 text-white font-black border border-zinc-700/80 text-sm',
      };
    }
    if (t.includes('shopit') || t.includes('cart') || t.includes('delivery') || t.includes('card registry') || t.includes('exchange')) {
      return {
        appName: title || 'Shopit Notification',
        color: '#818cf8',
        symbol: '🛍️',
        circleClass: 'bg-indigo-600 border border-indigo-400/20 text-white',
      };
    }
    if (t.includes('polynational') || t.includes('swiss wire') || t.includes('world elite') || t.includes('wire successful') || t.includes('poly')) {
      return {
        appName: title || 'Polynational Notification',
        color: '#fbbf24',
        symbol: '🌐',
        circleClass: 'bg-[#0F172A] border border-amber-500/30 text-amber-400',
      };
    }
    if (t.includes('btcgo')) {
      return {
        appName: title || 'BTCgo Wallet',
        color: '#f59e0b',
        symbol: '₿',
        circleClass: 'bg-gradient-to-tr from-amber-600 to-yellow-400 text-black font-black',
      };
    }
    if (t.includes('monipay')) {
      return {
        appName: title || 'MoniPay Notification',
        color: '#34d399',
        symbol: '₦',
        circleClass: 'bg-[#00C37A] border border-emerald-400/20 text-black font-extrabold',
      };
    }
    if (t.includes('music') || t.includes('song')) {
      return {
        appName: title || 'Music Notification',
        color: '#fb7185',
        symbol: '🎵',
        circleClass: 'bg-gradient-to-tr from-rose-500 to-pink-600 text-white',
      };
    }
    if (t.includes('mail') || t.includes('email') || t.includes('inbox') || t.includes('gmail')) {
      return {
        appName: title || 'Gmail',
        color: '#38bdf8',
        symbol: '✉️',
        circleClass: 'bg-gradient-to-b from-sky-400 to-sky-600 text-white',
      };
    }
    if (t.includes('storage') || t.includes('inventory')) {
      return {
        appName: title || 'Storage Notification',
        color: '#fb923c',
        symbol: '📦',
        circleClass: 'bg-gradient-to-tr from-amber-400 to-orange-600 text-white',
      };
    }
    return {
      appName: title || 'System',
      color: '#00C37A',
      symbol: '📱',
      circleClass: 'bg-zinc-850 text-white border border-zinc-700/40',
    };
  };

  useEffect(() => {
    const syncDelivery = () => {
      const saved = localStorage.getItem('storage_active_delivery');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.active) {
            setActiveDelivery(parsed);
            return;
          }
        } catch {}
      }
      setActiveDelivery((prev: any) => (prev === null ? prev : null));
    };

    syncDelivery();
    window.addEventListener('storage_delivery_updated', syncDelivery);
    window.addEventListener('storage', syncDelivery);
    return () => {
      window.removeEventListener('storage_delivery_updated', syncDelivery);
      window.removeEventListener('storage', syncDelivery);
    };
  }, []);

  const onClearNotificationRef = useRef(onClearNotification);
  useEffect(() => {
    onClearNotificationRef.current = onClearNotification;
  }, [onClearNotification]);

  const lastNotifRef = useRef<{ title: string; body: string; time: number } | null>(null);

  const isDuplicateNotification = (title: string, body: string) => {
    const now = Date.now();
    if (
      lastNotifRef.current &&
      lastNotifRef.current.title === title &&
      lastNotifRef.current.body === body &&
      now - lastNotifRef.current.time < 1500
    ) {
      return true;
    }
    lastNotifRef.current = { title, body, time: now };
    return false;
  };

  const dismissIslandNotification = () => {
    if (islandNotifTimerRef.current) {
      clearTimeout(islandNotifTimerRef.current);
      islandNotifTimerRef.current = null;
    }
    setActiveIslandNotif(null);
    setIslandState((prev) =>
      prev === 'expanded-notification'
        ? isScreenRecordingRef.current
          ? 'recording'
          : 'standard'
        : prev
    );
    if (onClearNotificationRef.current) {
      onClearNotificationRef.current();
    }
  };

  const presentIslandNotification = (title: string, body: string) => {
    if (screenModeRef.current !== 'unlocked') return;
    const id = 'island_notif_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    setActiveIslandNotif({ id, title, body });
    setIslandState((prev) => (prev.startsWith('faceid') ? prev : 'expanded-notification'));

    if (islandNotifTimerRef.current) {
      clearTimeout(islandNotifTimerRef.current);
    }
    islandNotifTimerRef.current = setTimeout(() => {
      islandNotifTimerRef.current = null;
      setActiveIslandNotif(null);
      setIslandState((prev) =>
        prev === 'expanded-notification'
          ? isScreenRecordingRef.current
            ? 'recording'
            : 'standard'
          : prev
      );
      if (onClearNotificationRef.current) {
        onClearNotificationRef.current();
      }
    }, 4200);
  };

  useEffect(() => {
    if (globalNotification) {
      if (!isDuplicateNotification(globalNotification.title, globalNotification.body)) {
        presentIslandNotification(globalNotification.title, globalNotification.body);
      }
    }
  }, [globalNotification, screenMode]);

  useEffect(() => {
    const handleCustomNotif = (e: Event) => {
      const customEvent = e as CustomEvent<{
        title: string;
        body: string;
        alreadyPersisted?: boolean;
      }>;
      if (!customEvent.detail) return;
      const { title, body, alreadyPersisted } = customEvent.detail;

      if (!isDuplicateNotification(title, body)) {
        if (!alreadyPersisted) {
          pushSystemNotification({
            title,
            messagePreview: body,
          });
        }
        presentIslandNotification(title, body);
      }
    };

    window.addEventListener('app_trigger_custom_notification', handleCustomNotif);
    return () => window.removeEventListener('app_trigger_custom_notification', handleCustomNotif);
  }, []);

  useEffect(() => {
    if (isPlaying && activeSong && !globalNotification && screenMode === 'unlocked') {
      setIslandState('expanded-music');
      const timer = setTimeout(() => {
        setIslandState(prev => (prev === 'expanded-music' ? (isScreenRecordingRef.current ? 'recording' : 'standard') : prev));
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [isPlaying, activeSong, screenMode]);

  // ==========================================
  // SCREENSHOT & SCREEN RECORDING CAPTURE
  // ==========================================
  const showTemporaryMediaNotice = (msg: string) => {
    setMediaNotice(msg);
    if (mediaNoticeTimerRef.current) {
      clearTimeout(mediaNoticeTimerRef.current);
    }
    mediaNoticeTimerRef.current = setTimeout(() => {
      setMediaNotice(prev => (prev === msg ? null : prev));
      mediaNoticeTimerRef.current = null;
    }, 3200);
  };

  const executeScreenshot = async (fromControlCenter: boolean) => {
    if (screenModeRef.current === 'off' || isCapturingRef.current || isScreenshotCapturing()) return;
    isCapturingRef.current = true;

    try {
      // 1. Trigger instant visual feedback (flash + shutter) IMMEDIATELY on press
      if (fromControlCenter) {
        setIsControlCenterOpen(false);
      }

      setIsFlashVisible(true);
      const savedVol = parseInt(localStorage.getItem('cc_volume') || '80', 10);
      playCameraShutterSound(Number.isFinite(savedVol) ? savedVol : 80);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      flashTimerRef.current = setTimeout(() => {
        setIsFlashVisible(false);
        flashTimerRef.current = null;
      }, 260);

      // Yield past the paint frame so the white flash renders visibly before capture work starts
      // (Flash overlay has data-capture-ignore="true", and Control Center is excluded when fromControlCenter is true)
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => setTimeout(resolve, 16))
      );

      // 2. Fast scale: 1 capture -> compressed 0.8 JPEG Blob -> immediate canvas cleanup (saved ONLY to real device storage)
      const targetEl = screenContainerRef.current;
      if (!targetEl) return;
      const result = await captureScreenToJpegBlob(targetEl, {
        ignoreControlCenter: fromControlCenter,
        ignoreDynamicIsland: true,
        ...(isIPhone18Pro ? { scale: 2, jpegQuality: 0.94 } : {}),
      });
      if (!result) return;

      // 3. Show Dynamic Island "Captured" confirmation AFTER capture so it is never baked into the screenshot
      if (screenshotIslandTimerRef.current) {
        clearTimeout(screenshotIslandTimerRef.current);
      }
      setIslandState('expanded-screenshot');
      screenshotIslandTimerRef.current = setTimeout(() => {
        setIslandState((prev) =>
          prev === 'expanded-screenshot'
            ? isScreenRecordingRef.current
              ? 'recording'
              : 'standard'
            : prev
        );
        screenshotIslandTimerRef.current = null;
      }, 750);

      // 4. Temporary ObjectURL for 3-second mini-thumbnail (strictly revoking previous & expiring URLs)
      if (thumbTimerRef.current) {
        clearTimeout(thumbTimerRef.current);
      }
      revokeThumbnailUrl();
      const thumbObjUrl = URL.createObjectURL(result.blob);
      screenshotThumbUrlRef.current = thumbObjUrl;
      setScreenshotThumbUrl(thumbObjUrl);
      thumbTimerRef.current = setTimeout(() => {
        setScreenshotThumbUrl(null);
        revokeThumbnailUrl();
        thumbTimerRef.current = null;
      }, 3000);

      // 5. Download compressed screenshot.jpg directly to the user's real device storage
      try {
        const dlUrl = URL.createObjectURL(result.blob);
        triggerFileDownload(dlUrl, `screenshot-${Date.now()}.jpg`);
        setTimeout(() => {
          URL.revokeObjectURL(dlUrl);
        }, 30000);
      } catch {
        showTemporaryMediaNotice('Browser blocked screenshot download.');
      }
    } catch (err) {
      console.error('Screenshot capture failed:', err);
      showTemporaryMediaNotice('Could not capture screenshot.');
    } finally {
      isCapturingRef.current = false;
    }
  };

  const stopScreenRecording = () => {
    isScreenRecordingRef.current = false;
    setIsScreenRecording(false);

    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
      recordingIntervalRef.current = null;
    }

    setIslandState((prev) => (prev === 'recording' ? 'standard' : prev));

    if (syntheticRecorderRef.current) {
      const handle = syntheticRecorderRef.current;
      syntheticRecorderRef.current = null;
      handle.stop();
    }
  };

  const startScreenRecording = () => {
    if (isScreenRecordingRef.current) return;
    setIsControlCenterOpen(false);

    const targetEl = screenContainerRef.current;
    if (!targetEl) {
      showTemporaryMediaNotice('Screen container unavailable.');
      return;
    }

    try {
      isScreenRecordingRef.current = true;
      setIsScreenRecording(true);
      setRecordingSeconds(0);
      setIslandState('recording');

      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      recordingIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

      syntheticRecorderRef.current = startSyntheticScreenRecorder(
        targetEl,
        (blob, mimeType) => {
          const isWebmOnly = mimeType.includes('webm') && !mimeType.includes('mp4');
          const fileExt = isWebmOnly ? 'webm' : 'mp4';
          const outMime = isWebmOnly ? mimeType : 'video/mp4';
          const finalBlob = blob.type === outMime ? blob : new Blob([blob], { type: outMime });
          const objectUrl = URL.createObjectURL(finalBlob);
          triggerFileDownload(objectUrl, `screenrecord-${Date.now()}.${fileExt}`);
          setTimeout(() => {
            URL.revokeObjectURL(objectUrl);
          }, 15000);
          showTemporaryMediaNotice(`Screen recording saved (.${fileExt.toUpperCase()}).`);
          pushSystemNotification({
            title: 'Screen Recording',
            messagePreview: `Saved ${fileExt.toUpperCase()} video (${Math.max(1, Math.round(finalBlob.size / 1024))} KB).`,
            timestamp: formatSimClockTime(getSimulatedTime()),
          });
        },
        () => {
          stopScreenRecording();
          showTemporaryMediaNotice('Could not capture screen recording video.');
        }
      );
    } catch (err) {
      console.error('Screen recording failed:', err);
      isScreenRecordingRef.current = false;
      setIsScreenRecording(false);
      setIslandState('standard');
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
        recordingIntervalRef.current = null;
      }
      showTemporaryMediaNotice('Screen recording is unsupported in this browser.');
    }
  };

  // ==========================================
  // HARDWARE BUTTON HANDLERS
  // ==========================================
  const triggerMuteToggle = () => {
    const prevMuted = isMuted;
    lastMuteClickRef.current = { time: Date.now(), prevMuted };

    const nextMuted = !prevMuted;
    setIsMuted(nextMuted);
    localStorage.setItem('ios_is_muted', String(nextMuted));
    window.dispatchEvent(new CustomEvent('ios_mute_updated', { detail: { isMuted: nextMuted } }));

    if (screenMode === 'off') return;

    if (muteTimerRef.current) {
      clearTimeout(muteTimerRef.current);
      muteTimerRef.current = null;
    }

    setIslandState(nextMuted ? 'expanded-silent' : 'expanded-ring');
    muteTimerRef.current = setTimeout(() => {
      setIslandState(prev =>
        prev === 'expanded-silent' || prev === 'expanded-ring'
          ? isScreenRecordingRef.current
            ? 'recording'
            : 'standard'
          : prev
      );
      muteTimerRef.current = null;
    }, 2400);
  };

  const toggleFlashlight = () => {
    const nextFlashlight = !isFlashlightOn;
    setIsFlashlightOn(nextFlashlight);
    localStorage.setItem(FLASHLIGHT_STORAGE_KEY, String(nextFlashlight));
    window.dispatchEvent(
      new CustomEvent(FLASHLIGHT_UPDATED_EVENT, { detail: { flashlight: nextFlashlight } })
    );

    if (screenModeRef.current === 'off') return;

    if (flashlightIslandTimerRef.current) {
      clearTimeout(flashlightIslandTimerRef.current);
      flashlightIslandTimerRef.current = null;
    }

    setIslandState('expanded-flashlight');
    flashlightIslandTimerRef.current = setTimeout(() => {
      setIslandState((prev) =>
        prev === 'expanded-flashlight'
          ? isScreenRecordingRef.current
            ? 'recording'
            : 'standard'
          : prev
      );
      flashlightIslandTimerRef.current = null;
    }, 2200);
  };

  const handleActionButtonPress = () => {
    const config = actionButtonConfig;

    if (config.type === 'app') {
      if (screenModeRef.current === 'off' || screenModeRef.current === 'locked') {
        if (islandState === 'faceid-scanning' || islandState === 'faceid-success') {
          pendingActionAppIdRef.current = config.appId;
          return;
        }

        const freshConfig = readSecurityConfig();
        setSecurityConfig(freshConfig);
        pendingActionAppIdRef.current = config.appId;
        setInstantUnlockActive(false);
        setScreenMode('locked');

        if (freshConfig.faceId) {
          startFaceIdScanAndUnlock();
        } else {
          setEnteredPasscode('');
          setPasscodeErrorMsg('');
          setShowEnteredAlpha(false);
          setShowPasscodeOnLock(true);
        }
        return;
      }

      pendingActionAppIdRef.current = null;
      setIsControlCenterOpen(false);
      onLaunchApp?.(config.appId);
      return;
    }

    switch (config.action) {
      case 'screenshot': {
        if (screenModeRef.current === 'off') {
          setInstantUnlockActive(false);
          setScreenMode('locked');
          setTimeout(() => {
            void executeScreenshot(false);
          }, 120);
          return;
        }
        void executeScreenshot(false);
        break;
      }
      case 'screen-record': {
        if (screenModeRef.current === 'off') {
          setInstantUnlockActive(false);
          setScreenMode('locked');
        }
        if (isScreenRecordingRef.current) {
          stopScreenRecording();
        } else {
          startScreenRecording();
        }
        break;
      }
      case 'flashlight': {
        toggleFlashlight();
        break;
      }
      case 'toggle-mute': {
        triggerMuteToggle();
        break;
      }
    }
  };

  const handleMuteButtonPress = () => {
    if (comboTriggeredRef.current) {
      comboTriggeredRef.current = false;
      return;
    }

    // Chord fallback: Power clicked right before Mute (screen just turned off) -> revert off & take Screenshot
    const recentPower = lastPowerClickRef.current;
    if (
      recentPower &&
      Date.now() - recentPower.time < 750 &&
      recentPower.prevScreenMode !== 'off'
    ) {
      lastPowerClickRef.current = null;
      setScreenMode(recentPower.prevScreenMode);
      void executeScreenshot(false);
      return;
    }

    triggerMuteToggle();
  };

  const handlePowerButtonPress = () => {
    if (comboTriggeredRef.current) {
      comboTriggeredRef.current = false;
      return;
    }

    // Chord fallback: Mute clicked right before Power -> revert Mute toggle & take Screenshot
    const recentMute = lastMuteClickRef.current;
    if (
      !isScreenRecordingRef.current &&
      recentMute &&
      Date.now() - recentMute.time < 550
    ) {
      lastMuteClickRef.current = null;
      setIsMuted(recentMute.prevMuted);
      localStorage.setItem('ios_is_muted', String(recentMute.prevMuted));
      window.dispatchEvent(new CustomEvent('ios_mute_updated', { detail: { isMuted: recentMute.prevMuted } }));
      if (muteTimerRef.current) {
        clearTimeout(muteTimerRef.current);
        muteTimerRef.current = null;
      }
      setIslandState(isScreenRecordingRef.current ? 'recording' : 'standard');
      void executeScreenshot(false);
      return;
    }

    lastPowerClickRef.current = { time: Date.now(), prevScreenMode: screenMode };

    // Stop active Screen Recording when Power button is pressed
    if (isScreenRecordingRef.current) {
      stopScreenRecording();
    }

    clearFaceIdTimers();
    if (muteTimerRef.current) {
      clearTimeout(muteTimerRef.current);
      muteTimerRef.current = null;
    }
    setIsControlCenterOpen(false);
    setIslandState('standard');

    if (fingerprintUnlockedThisPressRef.current) {
      fingerprintUnlockedThisPressRef.current = false;
      return;
    }

    if (screenMode === 'unlocked') {
      pendingActionAppIdRef.current = null;
      setLockedPendingAppId(null);
      setInstantUnlockActive(false);
      setScreenMode('off');
    } else if (screenMode === 'off') {
      pendingActionAppIdRef.current = null;
      setLockedPendingAppId(null);
      const freshConfig = readSecurityConfig();
      setSecurityConfig(freshConfig);
      setEnteredPasscode('');
      setPasscodeErrorMsg('');
      setShowEnteredAlpha(false);
      // If Passcode is active and Face ID is off, show Passcode keypad immediately on wake
      setShowPasscodeOnLock(!freshConfig.faceId && freshConfig.enabled);
      setInstantUnlockActive(false);
      setScreenMode('locked');
    } else {
      pendingActionAppIdRef.current = null;
      setLockedPendingAppId(null);
      setInstantUnlockActive(false);
      setScreenMode('off');
    }
  };

  // ==========================================
  // UNLOCK & FACE ID HANDLERS
  // ==========================================
  const completeUnlockToHome = () => {
    clearFaceIdTimers();
    setShowPasscodeOnLock(false);
    setLockedPendingAppId(null);
    setEnteredPasscode('');
    setPasscodeErrorMsg('');
    const pendingAppId = pendingActionAppIdRef.current;
    pendingActionAppIdRef.current = null;
    if (pendingAppId && onLaunchApp) {
      setIsControlCenterOpen(false);
      onLaunchApp(pendingAppId);
    } else if (onUnlock) {
      onUnlock();
    } else {
      onHomeClick();
    }
    setScreenMode('unlocked');
    setIslandState('standard');
  };

  const handleInstantFingerprintUnlock = (e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (screenModeRef.current !== 'locked') return;
    if (!hasFingerprintHardware || !fingerprintEnabled) return;
    pendingActionAppIdRef.current = null;
    setInstantUnlockActive(true);
    completeUnlockToHome();
  };

  const startFaceIdScanAndUnlock = () => {
    clearFaceIdTimers();
    setShowPasscodeOnLock(false);

    if (isAndroid) {
      setAndroidFaceScanning(true);
      faceIdUnlockTimerRef.current = setTimeout(() => {
        setAndroidFaceScanning(false);
        completeUnlockToHome();
      }, 2000);
      return;
    }

    setIslandState('faceid-scanning');

    // After 1-second delay, transition to green circle with white checkmark
    faceIdStageTimerRef.current = setTimeout(() => {
      setIslandState('faceid-success');

      // Once the checkmark appears, slide Lock Screen away to reveal destination & resize island back to normal
      faceIdUnlockTimerRef.current = setTimeout(() => {
        completeUnlockToHome();
      }, 380);
    }, 1000);
  };

  const handlePadlockUnlockTrigger = () => {
    if (screenMode !== 'locked') return;
    if (androidFaceScanning || islandState === 'faceid-scanning' || islandState === 'faceid-success') return;

    pendingActionAppIdRef.current = null;
    const freshConfig = readSecurityConfig();
    setSecurityConfig(freshConfig);

    // If Face ID is active: expand Dynamic Island downwards into rounded square with glowing green smiling face
    if (freshConfig.faceId) {
      startFaceIdScanAndUnlock();
      return;
    }

    // If Passcode is active instead of Face ID: render keypad/input
    if (freshConfig.enabled) {
      setShowPasscodeOnLock(true);
      return;
    }

    // Neither Face ID nor Passcode enabled: unlock directly
    completeUnlockToHome();
  };

  const verifyEnteredPasscode = (candidate: string) => {
    const expectedPin = securityConfig.enabled && securityConfig.pin ? securityConfig.pin : '0000';
    if (candidate === expectedPin) {
      completeUnlockToHome();
      return;
    }
    setPasscodeErrorMsg('Incorrect Passcode. Try again.');
    setPasscodeShakeKey(prev => prev + 1);
    setTimeout(() => {
      setEnteredPasscode('');
    }, 420);
  };

  const handleNumericPadDigit = (digit: string) => {
    if (passcodeErrorMsg) setPasscodeErrorMsg('');
    const effectiveType = securityConfig.enabled ? securityConfig.type : '4-digit';
    const maxLen =
      effectiveType === '4-digit'
        ? 4
        : effectiveType === '6-digit'
          ? 6
          : 32;
    if (enteredPasscode.length >= maxLen) return;
    const next = enteredPasscode + digit;
    setEnteredPasscode(next);

    if (effectiveType === '4-digit' && next.length === 4) {
      verifyEnteredPasscode(next);
    } else if (effectiveType === '6-digit' && next.length === 6) {
      verifyEnteredPasscode(next);
    }
  };

  const islandGeometry = (() => {
    if (islandState === 'standard' && isScreenRecording) {
      return { width: 172, height: 34, borderRadius: 22 };
    }
    switch (islandState) {
      case 'expanded-silent':
      case 'expanded-ring':
        return { width: 196, height: 38, borderRadius: 24 };
      case 'expanded-flashlight':
        return { width: 214, height: 40, borderRadius: 24 };
      case 'expanded-screenshot':
        return { width: 162, height: 32, borderRadius: 22 };
      case 'expanded-charging':
        return { width: 256, height: 42, borderRadius: 24 };
      case 'recording':
        return { width: 172, height: 34, borderRadius: 22 };
      case 'faceid-scanning':
      case 'faceid-success':
        return { width: 154, height: 154, borderRadius: 38 };
      case 'expanded-music':
        return { width: 264, height: 56, borderRadius: 26 };
      case 'expanded-alert':
        return { width: 220, height: 44, borderRadius: 24 };
      case 'expanded-notification':
        return { width: 336, height: 66, borderRadius: 30 };
      case 'expanded-delivery':
        return { width: 280, height: 54, borderRadius: 26 };
      default:
        if (screenMode === 'locked') {
          return isIPhone18Pro
            ? { width: 92, height: 25, borderRadius: 15 }
            : { width: 124, height: 34, borderRadius: 22 };
        }
        if (activeDelivery || isPlaying) {
          return isIPhone18Pro
            ? { width: 104, height: 25, borderRadius: 15 }
            : { width: 134, height: 34, borderRadius: 22 };
        }
        // iPhone 18 Pro uses a noticeably smaller compact Dynamic Island, while enlarging to full iPhone 17 size on alerts/notifications
        if (isIPhone18Pro) {
          return { width: 82, height: 24, borderRadius: 14 };
        }
        // Compact Dynamic Island: ~0.2in longer, slightly fuller, dead-centered
        return { width: 116, height: 34, borderRadius: 22 };
    }
  })();

  const isCompactIsland = islandState === 'standard' && !isScreenRecording;

  const formatRecDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${mins}:${rem.toString().padStart(2, '0')}`;
  };

  return (
    <div id="physical_phone_bezel_wrapper" className="relative flex flex-col items-center justify-center pt-6 pb-24 px-5 bg-transparent select-none">
      {/* 3D Perspective Stage allowing smooth 180-degree hardware flip to inspect Back of iPhone */}
      <div
        className={`relative shrink-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isSamsungZFold8
            ? foldUnfolded
              ? 'w-[760px] h-[836px]'
              : 'w-[404px] h-[860px]'
            : isModernShell
              ? 'w-[413px] h-[872px]'
              : 'w-[390px] h-[844px]'
        }`}
        style={use3DFlipStage ? { perspective: 1800 } : undefined}
      >
        <motion.div
          animate={use3DFlipStage ? { rotateY: isShowingBack ? 180 : 0 } : undefined}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
          style={
            use3DFlipStage
              ? { transformStyle: 'preserve-3d' }
              : { transformStyle: 'flat', transform: 'none' }
          }
          className="relative w-full h-full"
          id="iphone_chassis_assembly"
          data-device-model={deviceModel}
        >
          {/* FRONT FACE OF IPHONE */}
          <div
            className="relative w-full h-full"
            style={
              use3DFlipStage
                ? {
                    backfaceVisibility: 'hidden',
                    WebkitBackfaceVisibility: 'hidden',
                    pointerEvents: isShowingBack ? 'none' : 'auto',
                  }
                : undefined
            }
          >
        {/* Phone Left Hardware Buttons (Mute on iPhone only, Volume Up, Volume Down) */}
        <div className="absolute -left-[6px] top-36 flex flex-col gap-3.5 z-20 items-end">
          {/* Mute Switch (iPhone only — Android puts Mute in Settings & Control Center) */}
          {!isAndroid && (
            <button
              id="hardware_mute_btn"
              type="button"
              onPointerDown={() => {
                isMuteHeldRef.current = true;
                if (isPowerHeldRef.current && screenMode !== 'off') {
                  comboTriggeredRef.current = true;
                  void executeScreenshot(false);
                }
              }}
              onPointerUp={() => {
                isMuteHeldRef.current = false;
              }}
              onPointerLeave={() => {
                isMuteHeldRef.current = false;
              }}
              onPointerCancel={() => {
                isMuteHeldRef.current = false;
              }}
              onClick={handleMuteButtonPress}
              aria-label={isMuted ? 'Mute button (Silent active, press for Ring)' : 'Mute button (Ring active, press for Silent)'}
              title={isMuted ? 'Press to Ring (or press with Power for Screenshot)' : 'Press for Silent (or press with Power for Screenshot)'}
              className="group relative flex items-center justify-end py-1 pl-3 pr-0 -ml-3 cursor-pointer focus:outline-none"
            >
              <span
                className={`w-[6px] h-[30px] rounded-l-[4px] border-y border-l ${sideFinish.leftBtnBorder} shadow-[-2px_0_6px_rgba(0,0,0,0.75)] transition-transform duration-100 group-active:translate-x-[1.5px] flex items-center justify-center ${
                  isMuted
                    ? 'bg-gradient-to-r from-rose-500/85 via-zinc-600 to-zinc-800'
                    : `bg-gradient-to-r ${sideFinish.leftBtnGradient}`
                }`}
              />
            </button>
          )}

          {/* Volume Up */}
          <button
            id="hardware_vol_up_btn"
            type="button"
            onClick={() => {
              if (screenMode !== 'off') {
                setIslandState(isScreenRecordingRef.current ? 'recording' : 'standard');
              }
            }}
            aria-label="Volume Up"
            title="Volume Up"
            className="group relative flex items-center justify-end py-0.5 pl-3 pr-0 -ml-3 cursor-pointer focus:outline-none"
          >
            <span className={`w-[6px] h-[52px] rounded-l-[4px] bg-gradient-to-r ${sideFinish.leftBtnGradient} border-y border-l ${sideFinish.leftBtnBorder} shadow-[-2px_0_6px_rgba(0,0,0,0.75)] transition-transform duration-100 group-active:translate-x-[1.5px]`} />
          </button>

          {/* Volume Down */}
          <button
            id="hardware_vol_down_btn"
            type="button"
            onClick={() => {
              if (screenMode !== 'off') {
                setIslandState(isScreenRecordingRef.current ? 'recording' : 'standard');
              }
            }}
            aria-label="Volume Down"
            title="Volume Down"
            className="group relative flex items-center justify-end py-0.5 pl-3 pr-0 -ml-3 cursor-pointer focus:outline-none"
          >
            <span className={`w-[6px] h-[52px] rounded-l-[4px] bg-gradient-to-r ${sideFinish.leftBtnGradient} border-y border-l ${sideFinish.leftBtnBorder} shadow-[-2px_0_6px_rgba(0,0,0,0.75)] transition-transform duration-100 group-active:translate-x-[1.5px]`} />
          </button>
        </div>

        {/* Phone Right Hardware Buttons (Power / Side Button + iPhone 17 Pro Elongated Action/Capture Button) */}
        <div
          className={`absolute -right-[6px] z-20 flex flex-col items-start ${
            isModernShell ? 'top-44 gap-7' : 'top-52'
          }`}
        >
          <button
            id="hardware_power_btn"
            type="button"
            onPointerDown={(e) => {
              if (
                screenMode === 'locked' &&
                isGenericAndroid &&
                androidHasSideFingerprint &&
                fingerprintEnabled
              ) {
                fingerprintUnlockedThisPressRef.current = true;
                handleInstantFingerprintUnlock(e);
                return;
              }
              fingerprintUnlockedThisPressRef.current = false;
              isPowerHeldRef.current = true;
              if (isMuteHeldRef.current && screenMode !== 'off') {
                comboTriggeredRef.current = true;
                void executeScreenshot(false);
              }
            }}
            onPointerUp={() => {
              isPowerHeldRef.current = false;
            }}
            onPointerLeave={() => {
              isPowerHeldRef.current = false;
            }}
            onPointerCancel={() => {
              isPowerHeldRef.current = false;
            }}
            onClick={handlePowerButtonPress}
            aria-label={
              screenMode === 'locked' &&
              isGenericAndroid &&
              androidHasSideFingerprint &&
              fingerprintEnabled
                ? 'Side Fingerprint Sensor (Touch to Unlock Instantly)'
                : 'Power Button'
            }
            title={
              screenMode === 'locked' &&
              isGenericAndroid &&
              androidHasSideFingerprint &&
              fingerprintEnabled
                ? 'Touch Side Fingerprint Sensor to Unlock Instantly'
                : isScreenRecording
                  ? 'Press to Stop Screen Recording & Turn Screen Off'
                  : screenMode === 'off'
                    ? 'Wake to Lock Screen'
                    : 'Turn Screen Off (or press with Mute for Screenshot)'
            }
            className="group relative flex items-center justify-start py-1 pr-3 pl-0 -mr-3 cursor-pointer focus:outline-none"
          >
            <span
              className={`w-[6px] rounded-r-[4px] border-y border-r transition-transform duration-100 group-active:-translate-x-[1.5px] ${
                screenMode === 'locked' &&
                isGenericAndroid &&
                androidHasSideFingerprint &&
                fingerprintEnabled
                  ? 'border-emerald-300 bg-gradient-to-l from-emerald-300 via-emerald-500 to-teal-700 shadow-[0_0_14px_rgba(52,211,153,0.9),2px_0_8px_rgba(0,0,0,0.65)]'
                  : `${sideFinish.rightBtnBorder} bg-gradient-to-l ${sideFinish.rightBtnGradient} shadow-[2px_0_6px_rgba(0,0,0,0.75)]`
              } ${
                isModernShell ? 'h-[76px]' : 'h-[80px]'
              }`}
            />
          </button>

          {isModernShell && !isAndroid && (
            <button
              id="hardware_action_btn"
              type="button"
              onClick={handleActionButtonPress}
              aria-label={`Action Button (${formatActionButtonSummary(actionButtonConfig)})`}
              title={`Action Button: ${formatActionButtonSummary(actionButtonConfig)}`}
              className="group relative flex items-center justify-start py-1 pr-3 pl-0 -mr-3 cursor-pointer focus:outline-none"
            >
              <span className={`w-[7px] h-[108px] rounded-r-[5px] bg-gradient-to-l ${sideFinish.actionBtnGradient} border-y border-r ${sideFinish.actionBtnBorder} shadow-[2px_0_10px_rgba(0,0,0,0.45),2px_0_6px_rgba(0,0,0,0.8)] transition-transform duration-100 group-active:-translate-x-[2px] flex flex-col items-center justify-center`}>
                <span className={`w-[2px] h-10 rounded-full transition-colors ${sideFinish.actionAccentBar}`} />
              </span>
            </button>
          )}
        </div>

        {/* Main Bezel Body — outer edges subtly reflect the phone back color on the sides (Android uses big bezels, Z Fold 8 uses squared thin bezels, 18 Pro is more curved) */}
        <div
          id="iphone17_bezel"
          className={`relative transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col overflow-hidden ${sideFinish.ringClass} ${
            isSamsungZFold8
              ? foldUnfolded
                ? 'w-[760px] h-[836px] rounded-[16px] p-[3px]'
                : 'w-[404px] h-[860px] rounded-[16px] p-[3px]'
              : isIPhone18Pro
                ? 'w-[413px] h-[872px] rounded-[70px] p-[5px]'
                : isGenericAndroid
                  ? 'w-[413px] h-[872px] rounded-[46px] px-[10px] pt-[16px] pb-[20px]'
                  : isNotchIPhone
                    ? 'w-[404px] h-[860px] rounded-[56px] p-[9px]'
                    : isModernShell
                      ? 'w-[413px] h-[872px] rounded-[62px] p-[5px]'
                      : 'w-[390px] h-[844px] rounded-[60px] p-[5px]'
          }`}
          style={{
            boxSizing: 'border-box',
            background: isSamsungZFold8
              ? '#050608'
              : isGenericAndroid || isNotchIPhone
                ? '#060709'
                : sideFinish.bezelBg,
            boxShadow: sideFinish.bezelShadow,
            clipPath: `inset(0 round ${isSamsungZFold8 ? 16 : isIPhone18Pro ? 70 : isGenericAndroid ? 46 : isNotchIPhone ? 56 : isModernShell ? 62 : 60}px)`,
            WebkitClipPath: `inset(0 round ${isSamsungZFold8 ? 16 : isIPhone18Pro ? 70 : isGenericAndroid ? 46 : isNotchIPhone ? 56 : isModernShell ? 62 : 60}px)`,
          }}
        >
          {/* Screen Content Capsule — concentric border-radius & strict GPU corner clipping */}
          <div
            ref={screenContainerRef}
            id="iphone17_screen"
            className={`relative w-full h-full overflow-hidden flex flex-col select-none ${
              isSamsungZFold8
                ? 'rounded-[12px]'
                : isIPhone18Pro
                  ? 'rounded-[65px]'
                  : isGenericAndroid
                    ? 'rounded-[34px]'
                    : isNotchIPhone
                      ? 'rounded-[47px]'
                      : isModernShell
                        ? 'rounded-[57px]'
                        : 'rounded-[55px]'
            }`}
            style={{
              ...getWallpaperStyle(effectiveWallpaper),
              transition: 'background 0.42s cubic-bezier(0.22, 1, 0.36, 1)',
              isolation: 'isolate',
              overflow: 'hidden',
              borderRadius: `${isSamsungZFold8 ? 12 : isIPhone18Pro ? 65 : isGenericAndroid ? 34 : isNotchIPhone ? 47 : isModernShell ? 57 : 55}px`,
              clipPath: `inset(0 round ${isSamsungZFold8 ? 12 : isIPhone18Pro ? 65 : isGenericAndroid ? 34 : isNotchIPhone ? 47 : isModernShell ? 57 : 55}px)`,
              WebkitClipPath: `inset(0 round ${isSamsungZFold8 ? 12 : isIPhone18Pro ? 65 : isGenericAndroid ? 34 : isNotchIPhone ? 47 : isModernShell ? 57 : 55}px)`,
              WebkitMaskImage: '-webkit-radial-gradient(white, black)',
              transform: 'translateZ(0)',
            }}
          >
            {/* Samsung Z Fold 8 Fold/Unfold Black-Screen-Emerge Animation Overlay */}
            <AnimatePresence>
              {isSamsungZFold8 && foldBlackout && (
                <motion.div
                  key="zfold-blackout"
                  initial={{ opacity: 0.96 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="pointer-events-none absolute inset-0 z-[220] bg-black flex items-center justify-center"
                >
                  <div className="w-[1px] h-full bg-white/15" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Samsung Z Fold 8 Center Hinge Crease when Unfolded */}
            {isSamsungZFold8 && foldUnfolded && (
              <div
                id="zfold_center_hinge_crease"
                className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] z-[118]"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.08) 50%, rgba(0,0,0,0.22) 100%)',
                }}
              />
            )}

            {/* Samsung Z Fold 8 Front Punch-Hole Camera (Screen 1 folded OR right half unfolded; Screen 2 has NO front camera) */}
            {isSamsungZFold8 && (foldUnfolded || foldActiveScreen === 1) && (
              <div
                id="zfold_punchhole_cutout"
                className={`pointer-events-none absolute top-[12px] z-[125] w-[14px] h-[14px] rounded-full bg-[#040507] border border-white/10 flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.75)] ${
                  foldUnfolded ? 'left-[72%] -translate-x-1/2' : 'left-1/2 -translate-x-1/2'
                }`}
              >
                <div
                  className="w-[7px] h-[7px] rounded-full flex items-center justify-center"
                  style={{ background: 'radial-gradient(circle at 38% 35%, #253d73 0%, #090e1c 65%, #020305 100%)' }}
                >
                  <div className="w-[2px] h-[2px] rounded-full bg-sky-300/45 -translate-x-[0.5px] -translate-y-[0.5px]" />
                </div>
              </div>
            )}

            {/* Android Front Camera Cutout (Waterdrop V-Notch OR Center Punch-Hole — generic Android only) */}
            {isGenericAndroid && (
              androidInterfaceType === 'punchhole' ? (
                <div
                  id="android_punchhole_cutout"
                  className="pointer-events-none absolute top-[11px] left-1/2 -translate-x-1/2 z-[125] w-[18px] h-[18px] rounded-full bg-[#050608] border border-white/10 flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.75)]"
                >
                  <div
                    className="w-[9px] h-[9px] rounded-full flex items-center justify-center"
                    style={{ background: 'radial-gradient(circle at 38% 35%, #253d73 0%, #090e1c 65%, #020305 100%)' }}
                  >
                    <div className="w-[3px] h-[3px] rounded-full bg-sky-300/45 -translate-x-[1px] -translate-y-[1px]" />
                  </div>
                </div>
              ) : (
                <div
                  id="android_waterdrop_cutout"
                  className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-[125] w-[54px] h-[28px] bg-[#060709] rounded-b-[24px] flex flex-col items-center justify-end pb-[4px] shadow-[0_2px_8px_rgba(0,0,0,0.55)]"
                >
                  <div className="w-6 h-[2px] rounded-full bg-zinc-800/80 mb-[3px]" />
                  <div
                    className="w-[12px] h-[12px] rounded-full flex items-center justify-center border border-white/10"
                    style={{ background: 'radial-gradient(circle at 38% 35%, #253d73 0%, #090e1c 65%, #020305 100%)' }}
                  >
                    <div className="w-[3px] h-[3px] rounded-full bg-sky-300/45 -translate-x-[1px] -translate-y-[1px]" />
                  </div>
                </div>
              )
            )}
            {/* Dedicated full-bleed Home Screen wallpaper layer */}
            {activeApp === null && screenMode === 'unlocked' && (
              <div
                id="homescreen_wallpaper_layer"
                className="absolute inset-0 z-0 pointer-events-none"
                style={getWallpaperStyle(effectiveWallpaper)}
              />
            )}

            {/* iOS Status Bar & Top-Left Control Center Trigger */}
            {screenMode !== 'off' && (() => {
              const isLockView = screenMode === 'locked';
              const isLightStatusBar =
                !isControlCenterOpen &&
                !isLockView &&
                ((activeApp === null && !isDarkWallpaper(wallpaper)) ||
                  (activeApp !== null &&
                    (['notes', 'reminders', 'appstore', 'maps', 'settings'].includes(activeApp) ||
                      (activeApp === 'btcgo' && btcgoTheme === 'light') ||
                      (activeApp === 'whatsapp' && waTheme === 'light') ||
                      (activeApp === 'x' && xTheme === 'white') ||
                      (activeApp === 'facebook' && fbTheme === 'light'))));
              const statusBarColorClass = isLightStatusBar ? 'text-zinc-800/90 font-semibold' : 'text-white/95 font-semibold drop-shadow-xs';
              const iconColorClass = isLightStatusBar ? 'text-zinc-800' : 'text-white';

              return (
                <div
                  className={`absolute ${
                    isAndroid ? 'top-[8px] px-5' : isNotchIPhone ? 'top-[4px] px-5' : 'top-[15px] px-7'
                  } inset-x-0 h-[34px] flex justify-between items-center z-[124] bg-transparent ${statusBarColorClass} font-sans text-[11px] select-none pointer-events-none`}
                >
                  {/* Top-Left Time Trigger Zone (Tap or Swipe Down to open Control Center on Lock Screen or Unlocked) */}
                  <button
                    id="statusbar_time_trigger"
                    type="button"
                    onPointerDown={(e) => {
                      statusTimePointerStartRef.current = { x: e.clientX, y: e.clientY };
                      statusTimeSwipedRef.current = false;
                    }}
                    onPointerMove={(e) => {
                      if (!statusTimePointerStartRef.current || statusTimeSwipedRef.current) return;
                      const dy = e.clientY - statusTimePointerStartRef.current.y;
                      if (dy >= 14) {
                        statusTimeSwipedRef.current = true;
                        setIsControlCenterOpen(true);
                      }
                    }}
                    onPointerUp={() => {
                      statusTimePointerStartRef.current = null;
                    }}
                    onClick={() => {
                      if (statusTimeSwipedRef.current) {
                        statusTimeSwipedRef.current = false;
                        return;
                      }
                      setIsControlCenterOpen((prev) => !prev);
                    }}
                    aria-label="Open Control Center"
                    title="Tap or swipe down for Control Center"
                    className="pointer-events-auto min-w-[64px] min-h-[34px] px-2 flex items-center justify-start font-semibold tracking-tight tabular-nums cursor-pointer active:opacity-70 transition-opacity focus:outline-none"
                  >
                    <StatusBarClock />
                  </button>

                  {/* Top-Right Status Icons */}
                  <div className="flex items-center gap-1.5 pointer-events-none" id="statusbar_icons">
                    {airplaneMode ? (
                      <Plane id="statusbar_airplane_icon" className={`w-3.5 h-3.5 ${iconColorClass}`} />
                    ) : !isAndroid ? (
                      <>
                        {cellular && (
                          <div className="flex items-center gap-[3px]">
                            <svg
                              id="statusbar_cellular_icon"
                              viewBox="0 0 18 12"
                              className={`w-[16px] h-[11px] ${iconColorClass}`}
                              aria-label={`Cellular signal ${iosSignalBars} of 4 bars`}
                            >
                              <rect x="0.8" y="8" width="2.9" height="3.6" rx="0.9" fill="currentColor" opacity={iosSignalBars >= 1 ? 1 : 0.28} />
                              <rect x="5" y="5.7" width="2.9" height="5.9" rx="0.9" fill="currentColor" opacity={iosSignalBars >= 2 ? 1 : 0.28} />
                              <rect x="9.2" y="3.3" width="2.9" height="8.3" rx="0.9" fill="currentColor" opacity={iosSignalBars >= 3 ? 1 : 0.28} />
                              <rect x="13.4" y="0.9" width="2.9" height="10.7" rx="0.9" fill="currentColor" opacity={iosSignalBars >= 4 ? 1 : 0.28} />
                            </svg>
                            {!wifi && (
                              <span className={`text-[9.5px] font-bold tracking-tight leading-none ${iconColorClass}`}>
                                LTE
                              </span>
                            )}
                          </div>
                        )}
                        {wifi && (
                          <svg
                            id="statusbar_wifi_icon"
                            viewBox="0 0 20 15"
                            className={`w-[15px] h-[11px] ${iconColorClass}`}
                            fill="currentColor"
                            aria-label="Wi-Fi connected"
                          >
                            <path d="M10 11.4a1.85 1.85 0 1 0 0 3.7 1.85 1.85 0 0 0 0-3.7Zm-3.6-2.1a5.2 5.2 0 0 1 7.2 0 .95.95 0 1 0 1.3-1.38 7.1 7.1 0 0 0-9.8 0 .95.95 0 1 0 1.3 1.38Zm-3.3-3.2a9.9 9.9 0 0 1 13.8 0 .95.95 0 1 0 1.33-1.35 11.8 11.8 0 0 0-16.46 0 .95.95 0 1 0 1.33 1.35Z" />
                          </svg>
                        )}
                      </>
                    ) : (
                      <>
                        {cellular && (
                          <svg
                            id="statusbar_cellular_icon"
                            viewBox="0 0 18 12"
                            className={`w-[15px] h-[10px] ${iconColorClass}`}
                            fill="currentColor"
                            aria-label="Cellular signal"
                          >
                            <rect x="1" y="8" width="2.6" height="3.5" rx="1" />
                            <rect x="5" y="5.8" width="2.6" height="5.7" rx="1" />
                            <rect x="9" y="3.4" width="2.6" height="8.1" rx="1" />
                            <rect x="13" y="1" width="2.6" height="10.5" rx="1" />
                          </svg>
                        )}
                        {wifi && (
                          <svg
                            id="statusbar_wifi_icon"
                            viewBox="0 0 18 14"
                            className={`w-[14px] h-[11px] ${iconColorClass}`}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            aria-label="Wi-Fi connected"
                          >
                            <path d="M1.8 5.1a10.2 10.2 0 0 1 14.4 0" />
                            <path d="M4.6 8a6.2 6.2 0 0 1 8.8 0" />
                            <circle cx="9" cy="11.2" r="1.25" fill="currentColor" stroke="none" />
                          </svg>
                        )}
                      </>
                    )}
                    {bluetooth && (
                      <svg
                        id="statusbar_bluetooth_icon"
                        viewBox="0 0 12 16"
                        className={`w-[9px] h-[11px] opacity-85 ${iconColorClass}`}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-label="Bluetooth on"
                      >
                        <path d="M6 1.5v13l4-3.5-8-6 8-3.5-4-0z" />
                        <path d="M2 11l8-6" />
                      </svg>
                    )}
                    <div className="flex items-center" id="statusbar_battery">
                      <div className="relative flex items-center shrink-0">
                        {!isAndroid ? (
                          battery.isCharging && !battery.showBatteryPercent ? (
                            /* Exact iOS Charging Battery Icon: rounded green fill over grey track + centered black lightning bolt */
                            <div
                              id="statusbar_battery_charging_icon"
                              className="relative w-[32px] h-[14.5px] rounded-[4.5px] bg-[#9B9BA0]/75 overflow-hidden flex items-center justify-center transition-all duration-300"
                            >
                              <div
                                id="statusbar_battery_fill"
                                className="absolute left-0 top-0 bottom-0 bg-[#34C759] transition-all duration-500"
                                style={{ width: `${Math.max(0, Math.min(100, battery.batteryLevel))}%` }}
                              />
                              <svg
                                id="statusbar_charging_bolt"
                                viewBox="0 0 12 16"
                                width="8.5"
                                height="11"
                                className="relative z-10 text-black drop-shadow-[0_0_0.5px_rgba(255,255,255,0.25)]"
                                fill="currentColor"
                                aria-label="Charging"
                              >
                                <path d="M7.2 0.8L1.5 9.1h4.1l-0.8 6.1 5.7-8.3H6.4l0.8-6.1z" />
                              </svg>
                            </div>
                          ) : (
                            <div
                              className={`relative w-[32px] h-[14.5px] rounded-[4.5px] flex items-center justify-center overflow-hidden transition-all duration-300 ${
                                battery.isCharging
                                  ? 'bg-[#9B9BA0]/70'
                                  : battery.lowPowerMode
                                    ? 'border-[1.4px] border-[#FFD60A]/90 bg-zinc-900/45'
                                    : battery.batteryLevel <= 20
                                      ? 'border-[1.4px] border-[#FF3B30]/95 bg-zinc-900/45'
                                      : isLightStatusBar
                                        ? 'border-[1.4px] border-zinc-800/75 bg-white/35'
                                        : 'border-[1.4px] border-white/80 bg-black/30'
                              }`}
                            >
                              <div className={`absolute ${battery.isCharging ? 'inset-0' : 'inset-[1.5px] rounded-[2.5px]'} overflow-hidden flex items-center`}>
                                <div
                                  id="statusbar_battery_fill"
                                  className={`h-full ${battery.isCharging ? '' : 'rounded-[2px]'} transition-all duration-500 ${
                                    battery.isCharging
                                      ? 'bg-[#34C759]'
                                      : battery.lowPowerMode
                                        ? 'bg-[#FFD60A]'
                                        : battery.batteryLevel <= 20
                                          ? 'bg-[#FF3B30]'
                                          : isLightStatusBar
                                            ? 'bg-zinc-900'
                                            : 'bg-white'
                                  }`}
                                  style={{ width: `${Math.max(0, Math.min(100, battery.batteryLevel))}%` }}
                                />
                              </div>
                              {battery.showBatteryPercent && (
                                <div className="absolute inset-0 z-10 flex items-center justify-center gap-[0.5px] pointer-events-none px-0.5">
                                  <span
                                    id="statusbar_battery_percent"
                                    className={`text-[8.5px] font-extrabold leading-none tracking-tight whitespace-nowrap tabular-nums ${
                                      battery.isCharging
                                        ? 'text-black'
                                        : battery.batteryLevel >= 55
                                          ? isLightStatusBar
                                            ? 'text-white'
                                            : 'text-zinc-950'
                                          : isLightStatusBar
                                            ? 'text-zinc-900'
                                            : 'text-white'
                                    }`}
                                  >
                                    {battery.batteryLevel}
                                  </span>
                                  {battery.isCharging && (
                                    <svg
                                      id="statusbar_charging_bolt"
                                      viewBox="0 0 12 16"
                                      width="5.5"
                                      height="7.5"
                                      className="w-[5.5px] h-[7.5px] shrink-0 text-black"
                                      fill="currentColor"
                                      aria-label="Charging"
                                    >
                                      <path d="M7.2 0.8L1.5 9.1h4.1l-0.8 6.1 5.7-8.3H6.4l0.8-6.1z" />
                                    </svg>
                                  )}
                                </div>
                              )}
                            </div>
                          )
                        ) : (
                        <div
                          className={`relative w-[42px] h-[16px] rounded-full p-[1.5px] flex items-center justify-center overflow-hidden transition-all duration-300 ${
                            battery.isCharging
                              ? 'border border-[#30D158]/90 bg-zinc-900/60 shadow-[0_0_8px_rgba(48,209,88,0.5)]'
                              : battery.lowPowerMode
                                ? 'border border-[#FFD60A]/85 bg-zinc-900/55'
                                : battery.batteryLevel <= 20
                                  ? 'border border-[#FF3B30]/85 bg-zinc-900/55'
                                  : isLightStatusBar
                                    ? 'border border-zinc-700/55 bg-zinc-900/45'
                                    : 'border border-white/55 bg-black/45'
                          }`}
                        >
                          {/* Dynamic Proportional Fill Layer */}
                          <div className="absolute inset-[1.5px] rounded-full overflow-hidden flex items-center">
                            <div
                              id="statusbar_battery_fill"
                              className={`h-full rounded-full transition-all duration-500 ${
                                battery.isCharging
                                  ? 'bg-[#30D158] shadow-[0_0_8px_rgba(48,209,88,0.85)]'
                                  : battery.lowPowerMode
                                    ? 'bg-[#FFD60A]'
                                    : battery.batteryLevel <= 20
                                      ? 'bg-[#FF3B30]'
                                      : 'bg-white'
                              }`}
                              style={{ width: `${Math.max(0, Math.min(100, battery.batteryLevel))}%` }}
                            />
                          </div>

                          {/* Percentage Text + Charging Lightning Bolt Centered Inside Pill */}
                          <div className="absolute inset-0 z-10 flex items-center justify-center gap-[1px] pointer-events-none px-1">
                            <span
                              id="statusbar_battery_percent"
                              className={`text-[8px] font-extrabold leading-none tracking-tight whitespace-nowrap tabular-nums ${
                                battery.batteryLevel >= 55
                                  ? 'text-zinc-950'
                                  : 'text-white'
                              }`}
                            >
                              {battery.batteryLevel}%
                            </span>
                            {battery.isCharging && (
                              <svg
                                id="statusbar_charging_bolt"
                                viewBox="0 0 12 16"
                                width="6"
                                height="8"
                                className={`w-[6px] h-[8px] shrink-0 ${
                                  battery.batteryLevel >= 55 ? 'text-zinc-950' : 'text-white'
                                }`}
                                fill="currentColor"
                                aria-label="Charging"
                              >
                                <path d="M7.2 0.8L1.5 9.1h4.1l-0.8 6.1 5.7-8.3H6.4l0.8-6.1z" />
                              </svg>
                            )}
                          </div>
                        </div>
                        )}
                        {/* Positive Battery Terminal Nub */}
                        <div
                          className={`w-[2px] h-[5px] rounded-r-full ml-[1px] ${
                            battery.isCharging
                              ? 'bg-[#30D158]/90'
                              : battery.lowPowerMode
                                ? 'bg-[#FFD60A]/85'
                                : battery.batteryLevel <= 20
                                  ? 'bg-[#FF3B30]/85'
                                  : isLightStatusBar
                                    ? 'bg-zinc-700/55'
                                    : 'bg-white/55'
                          }`}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Brightness Overlay Filter */}
            <div
              className="absolute inset-0 pointer-events-none z-[110] transition-opacity duration-200 bg-black"
              style={{ opacity: (100 - screenBrightness) / 100 * 0.75 }}
            />

            {/* Control Center Overlay (Accessible on both Unlocked & Lock Screen) */}
            <AnimatePresence>
              {isControlCenterOpen && screenMode !== 'off' && (
                <ControlCenter
                  isOpen={isControlCenterOpen}
                  onClose={() => setIsControlCenterOpen(false)}
                  activeSong={activeSong}
                  isPlaying={isPlaying}
                  setIsPlaying={setIsPlaying}
                  onLaunchApp={(appId) => {
                    if (screenMode === 'locked') {
                      if (appId === 'settings' || appId === 'calculator') {
                        setIsControlCenterOpen(false);
                        setLockedPendingAppId(appId);
                        return;
                      }
                      const fresh = readSecurityConfig();
                      if (fresh.enabled && !fresh.faceId) {
                        setIsControlCenterOpen(false);
                        pendingActionAppIdRef.current = appId;
                        setShowPasscodeOnLock(true);
                        return;
                      }
                      setScreenMode('unlocked');
                    }
                    if (onLaunchApp) onLaunchApp(appId);
                  }}
                  onTakeScreenshot={() => {
                    void executeScreenshot(true);
                  }}
                  onStartScreenRecord={() => {
                    startScreenRecording();
                  }}
                  onStopScreenRecord={() => {
                    stopScreenRecording();
                  }}
                  isScreenRecording={isScreenRecording}
                  songs={songs}
                  setActiveSong={setActiveSong}
                  setPlaybackSeconds={setPlaybackSeconds}
                />
              )}
            </AnimatePresence>

            {/* Classic iPhone 12 Pro / 13 Pro Notch (NOT Dynamic Island) */}
            {isNotchIPhone && screenMode !== 'off' && (
              <div
                id="iphone_classic_notch"
                onClick={() => {
                  if (screenMode === 'locked') {
                    handlePadlockUnlockTrigger();
                  } else if (isScreenRecording) {
                    stopScreenRecording();
                  }
                }}
                className={`absolute top-0 left-1/2 -translate-x-1/2 z-[125] bg-[#060709] rounded-b-[20px] flex items-center justify-center gap-3 shadow-[0_2px_8px_rgba(0,0,0,0.55)] cursor-pointer ${
                  isIPhone12Pro ? 'w-[202px] h-[30px]' : 'w-[162px] h-[30px]'
                }`}
              >
                {/* Earpiece speaker grille */}
                <div
                  className={`${
                    isIPhone12Pro ? 'w-[48px] h-[4.5px]' : 'w-[54px] h-[4px]'
                  } rounded-full bg-[#1a1c20] border border-white/[0.04]`}
                />
                {/* Almost-invisible front TrueDepth camera lens */}
                <div
                  className="w-[10px] h-[10px] rounded-full opacity-[0.22]"
                  style={{
                    background:
                      'radial-gradient(circle at 38% 34%, #111c36 0%, #05070e 60%, #000000 100%)',
                  }}
                />
                {isScreenRecording && (
                  <span className="absolute left-3 w-2 h-2 rounded-full bg-[#FF3B30] animate-pulse" />
                )}
              </div>
            )}

            {/* Dynamic Island Container dead-centered at the top (iPhone 16+ only — Notch on 12/13 Pro, pop-ups on Android) */}
            {!isAndroid && screenMode !== 'off' && (!isNotchIPhone || !isCompactIsland) && (
              <div
                id="dynamic_island_container"
                className={`absolute ${
                  isNotchIPhone ? 'top-[34px]' : 'top-[15px]'
                } left-1/2 -translate-x-1/2 flex items-start justify-center z-[125] pointer-events-none`}
              >
                <motion.div
                  id="dynamic_island"
                  initial={false}
                  animate={{
                    width: islandGeometry.width,
                    height: islandGeometry.height,
                    borderRadius: islandGeometry.borderRadius,
                  }}
                  transition={
                    isCompactIsland
                      ? {
                          // Smooth, fluid, unhurried return to Dynamic Island from notifications & alerts
                          duration: 0.68,
                          ease: [0.22, 1, 0.36, 1],
                        }
                      : {
                          type: 'spring',
                          stiffness: 260,
                          damping: 27,
                          mass: 0.95,
                        }
                  }
                  style={{
                    transformOrigin: 'top center',
                    boxShadow:
                      islandState === 'expanded-notification'
                        ? '0 14px 36px rgba(0,0,0,0.68), inset 0 0.5px 1px rgba(255,255,255,0.16)'
                        : '0 6px 20px rgba(0,0,0,0.52), inset 0 0.5px 1px rgba(255,255,255,0.12)',
                  }}
                  onClick={() => {
                    if (isScreenRecording && (islandState === 'recording' || islandState === 'standard')) {
                      stopScreenRecording();
                      return;
                    }
                    if (screenMode === 'locked') {
                      handlePadlockUnlockTrigger();
                      return;
                    }
                    if (islandState === 'expanded-notification') {
                      dismissIslandNotification();
                    } else if (islandState === 'expanded-delivery') {
                      setIslandState(isScreenRecording ? 'recording' : 'standard');
                    } else if (
                      islandState === 'expanded-silent' ||
                      islandState === 'expanded-ring' ||
                      islandState === 'expanded-screenshot' ||
                      islandState === 'expanded-charging' ||
                      islandState === 'expanded-flashlight'
                    ) {
                      setIslandState(isScreenRecording ? 'recording' : 'standard');
                    } else if (islandState === 'standard' && activeDelivery) {
                      setIslandState('expanded-delivery');
                    } else if (islandState === 'standard' && isPlaying && activeSong) {
                      setIslandState('expanded-music');
                    } else {
                      setIslandState(isScreenRecording ? 'recording' : 'standard');
                    }
                  }}
                  className="relative bg-black border border-white/10 text-white hover:border-zinc-700/80 transition-colors pointer-events-auto cursor-pointer overflow-hidden ios-gpu-layer"
                >
                  <AnimatePresence initial={false}>
                    {islandState === 'faceid-scanning' ? (
                      <motion.div
                        id="island_faceid_scanning"
                        key="faceid-scanning"
                        initial={{ opacity: 0, scale: 0.82 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.85 }}
                        transition={{ duration: 0.24, ease: IOS_GPU_EASE }}
                        className="absolute inset-0 w-full h-full flex flex-col items-center justify-center gap-2"
                      >
                        <motion.div
                          animate={{ scale: [0.96, 1.04, 0.96] }}
                          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                          className="text-[#30D158] drop-shadow-[0_0_14px_rgba(48,209,88,0.9)]"
                        >
                          <svg
                            viewBox="0 0 64 64"
                            className="w-16 h-16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            {/* Outer corner brackets */}
                            <path d="M10 20V14a4 4 0 0 1 4-4h6" />
                            <path d="M44 10h6a4 4 0 0 1 4 4v6" />
                            <path d="M54 44v6a4 4 0 0 1-4 4h-6" />
                            <path d="M20 54h-6a4 4 0 0 1-4-4v-6" />
                            {/* Eyes */}
                            <path d="M23 24v5" />
                            <path d="M41 24v5" />
                            {/* Nose */}
                            <path d="M32 24v10l-3 2" />
                            {/* Smiling mouth */}
                            <path d="M23 41c2.5 3.5 5.5 5 9 5s6.5-1.5 9-5" />
                          </svg>
                        </motion.div>
                      </motion.div>
                    ) : islandState === 'faceid-success' ? (
                      <motion.div
                        id="island_faceid_success"
                        key="faceid-success"
                        initial={{ opacity: 0, scale: 0.65 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.85 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                        className="absolute inset-0 w-full h-full flex items-center justify-center"
                      >
                        <div className="w-16 h-16 rounded-full bg-[#30D158] flex items-center justify-center shadow-[0_0_24px_rgba(48,209,88,0.75)]">
                          <Check className="w-9 h-9 text-white stroke-[3.2]" />
                        </div>
                      </motion.div>
                    ) : islandState === 'expanded-silent' ? (
                      <motion.div
                        id="island_silent_widget"
                        key="silent"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.24, ease: IOS_GPU_EASE }}
                        className="absolute inset-0 flex items-center justify-between w-full h-full px-4"
                      >
                        <div className="flex items-center gap-1.5">
                          <BellOff className="w-4 h-4 text-[#FF453A] shrink-0 stroke-[2.4]" />
                        </div>
                        <span className="text-[12px] font-semibold tracking-tight text-[#FF453A]">
                          Silent
                        </span>
                      </motion.div>
                    ) : islandState === 'expanded-ring' ? (
                      <motion.div
                        id="island_ring_widget"
                        key="ring"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.24, ease: IOS_GPU_EASE }}
                        className="absolute inset-0 flex items-center justify-between w-full h-full px-4"
                      >
                        <div className="flex items-center gap-1.5">
                          <Bell className="w-4 h-4 text-zinc-400 shrink-0 stroke-[2.3]" />
                        </div>
                        <span className="text-[12px] font-semibold tracking-tight text-zinc-300">
                          Ring
                        </span>
                      </motion.div>
                    ) : islandState === 'expanded-flashlight' ? (
                      <motion.div
                        id="island_flashlight_widget"
                        key="flashlight"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.24, ease: IOS_GPU_EASE }}
                        className="absolute inset-0 flex items-center justify-between w-full h-full px-4"
                      >
                        <div className="flex items-center gap-1.5">
                          <Flashlight className={`w-4 h-4 shrink-0 ${isFlashlightOn ? 'text-amber-300' : 'text-zinc-400'}`} />
                        </div>
                        <span className={`text-[11.5px] font-semibold tracking-tight ${isFlashlightOn ? 'text-amber-200' : 'text-zinc-300'}`}>
                          {isFlashlightOn ? 'Flashlight On' : 'Flashlight Off'}
                        </span>
                      </motion.div>
                    ) : islandState === 'expanded-notification' && activeIslandNotif ? (() => {
                      const nt = getNotificationType(activeIslandNotif.title);
                      return (
                        <motion.div
                          id="island_notification_widget"
                          key={activeIslandNotif.id}
                          initial={{ opacity: 0, scale: 0.92, filter: 'blur(4px)' }}
                          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                          exit={{ opacity: 0, scale: 0.88, filter: 'blur(4px)' }}
                          transition={{ duration: 0.34, ease: IOS_GPU_EASE }}
                          onClick={(e) => {
                            e.stopPropagation();
                            dismissIslandNotification();
                          }}
                          className="absolute inset-0 flex items-center gap-3 w-full h-full text-left px-3.5 py-1.5 cursor-pointer"
                        >
                          <div className={`w-9 h-9 rounded-full font-black flex items-center justify-center text-xs shrink-0 shadow-sm font-sans select-none overflow-hidden ${nt.circleClass}`}>
                            {nt.symbol}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[9.5px] font-extrabold uppercase tracking-wider leading-none truncate" style={{ color: nt.color }}>
                              {nt.appName}
                            </p>
                            <p className="text-[11px] font-semibold text-white line-clamp-2 mt-1 leading-snug">
                              {activeIslandNotif.body}
                            </p>
                          </div>
                        </motion.div>
                      );
                    })() : islandState === 'expanded-delivery' && activeDelivery ? (
                      <motion.div
                        id="island_delivery_widget"
                        key="delivery"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.28, ease: IOS_GPU_EASE }}
                        className="absolute inset-0 flex flex-col justify-center w-full h-full text-left font-sans px-4"
                      >
                        <div className="flex justify-between items-center w-full">
                          <span className="text-[7.5px] uppercase tracking-widest text-[#00C37A] font-black font-mono">Real-Time Dispatch</span>
                          <span className="text-[8.5px] text-amber-400 font-extrabold font-mono">{activeDelivery.progress}%</span>
                        </div>
                        <div className="flex justify-between items-center text-[9px] mt-0.5 font-bold">
                          <span className="truncate max-w-[130px] text-slate-100">{activeDelivery.itemName}</span>
                          <span className="text-zinc-400 text-[8px] font-mono shrink-0">{activeDelivery.status}</span>
                        </div>
                        <div className="w-full bg-zinc-800 h-1 rounded-full mt-1 overflow-hidden">
                          <div className="bg-[#00C37A] h-full transition-all duration-300" style={{ width: `${activeDelivery.progress}%` }}></div>
                        </div>
                      </motion.div>
                    ) : islandState === 'expanded-music' && activeSong ? (
                      <motion.div
                        id="island_music_widget"
                        key="music"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.28, ease: IOS_GPU_EASE }}
                        className="absolute inset-0 flex items-center justify-between w-full h-full text-left px-3.5"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${activeSong.coverGradient} flex items-center justify-center text-white shrink-0`}>
                            <Radio className="w-4 h-4 text-white/70" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold truncate text-white leading-tight">{activeSong.title}</p>
                            <p className="text-[8px] text-zinc-400 truncate mt-0.5 leading-none">{activeSong.artist}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 ml-4">
                          <button
                            id="island_music_control_btn"
                            onClick={(e) => { e.stopPropagation(); setIsPlaying(!isPlaying); }}
                            className="p-1 hover:bg-zinc-850 rounded-full cursor-pointer focus:outline-none"
                          >
                            {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white" />}
                          </button>
                          <div className="flex gap-0.5 items-end h-3 shrink-0">
                            <span className="w-0.5 h-2 bg-rose-400 rounded-full animate-bounce"></span>
                            <span className="w-0.5 h-3 bg-rose-450 rounded-full animate-bounce [animation-delay:0.1s]"></span>
                            <span className="w-0.5 h-1.5 bg-rose-500 rounded-full animate-bounce [animation-delay:0.25s]"></span>
                          </div>
                        </div>
                      </motion.div>
                    ) : islandState === 'expanded-charging' ? (
                      <motion.div
                        id="island_charging_widget"
                        key="charging-island"
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        transition={{ duration: 0.26, ease: IOS_GPU_EASE }}
                        className="absolute inset-0 flex items-center justify-between w-full h-full px-4"
                      >
                        <span className="text-[11.5px] font-semibold tracking-tight text-white">
                          Charging
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-[11.5px] font-bold tabular-nums text-[#30D158]">
                            {battery.batteryLevel}%
                          </span>
                          <div className="relative flex items-center">
                            <div className="w-[24px] h-[12px] rounded-full border border-[#30D158]/80 bg-[#30D158]/15 p-[1.5px] flex items-center shadow-[0_0_8px_rgba(48,209,88,0.6)]">
                              <div className="w-full h-full rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-[#30D158]"
                                  style={{ width: `${Math.max(0, Math.min(100, battery.batteryLevel))}%` }}
                                />
                              </div>
                            </div>
                            <Zap className="w-3 h-3 text-[#30D158] fill-[#30D158] ml-1 shrink-0" />
                          </div>
                        </div>
                      </motion.div>
                    ) : islandState === 'expanded-screenshot' ? (
                      <motion.div
                        id="island_screenshot_widget"
                        key="screenshot-island"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ duration: 0.22, ease: IOS_GPU_EASE }}
                        className="absolute inset-0 flex items-center justify-between w-full h-full px-4"
                      >
                        <div className="w-2.5 h-2.5 rounded-full bg-[#0d0d0d] border border-zinc-800 shrink-0" />
                        <span className="text-[10.5px] font-semibold tracking-tight text-white/90">
                          Captured
                        </span>
                      </motion.div>
                    ) : islandState === 'recording' || (islandState === 'standard' && isScreenRecording) ? (
                      <motion.div
                        id="island_recording_widget"
                        key="recording-island"
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        transition={{ duration: 0.24, ease: IOS_GPU_EASE }}
                        onClick={(e) => {
                          e.stopPropagation();
                          stopScreenRecording();
                        }}
                        title="Tap to stop recording and download video"
                        className="absolute inset-0 flex items-center justify-between w-full h-full px-3.5 cursor-pointer"
                      >
                        {/* Clickable Pulsing / Beeping Red REC Indicator on left side of Dynamic Island */}
                        <button
                          id="island_recording_stop_btn"
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            stopScreenRecording();
                          }}
                          aria-label="Stop Screen Recording"
                          title="Tap to stop recording"
                          className="flex items-center gap-2 py-1 px-1 -ml-1 rounded-full hover:bg-white/10 active:scale-95 transition cursor-pointer focus:outline-none"
                        >
                          <span id="island_recording_red_dot" className="relative flex h-2.5 w-2.5 shrink-0">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF3B30] opacity-80" />
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#FF3B30] shadow-[0_0_8px_rgba(255,59,48,0.9)]" />
                          </span>
                          <span className="text-[10px] font-semibold tracking-tight text-[#FF453A]">
                            REC
                          </span>
                        </button>
                        <span className="text-[10.5px] font-semibold tabular-nums text-white/90">
                          {formatRecDuration(recordingSeconds)}
                        </span>
                      </motion.div>
                    ) : screenMode === 'locked' ? (
                      <motion.div
                        id="island_lock_padlock_widget"
                        key="lock-padlock"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.3, ease: IOS_GPU_EASE }}
                        className="absolute inset-0 w-full h-full flex items-center justify-between px-2.5"
                      >
                        {/* Small padlock icon on the left side inside Dynamic Island */}
                        <button
                          id="dynamic_island_padlock_btn"
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handlePadlockUnlockTrigger();
                          }}
                          aria-label="Unlock with Face ID"
                          title="Tap padlock to unlock"
                          className="flex items-center justify-center w-5 h-5 rounded-full text-white hover:text-emerald-400 transition-colors cursor-pointer"
                        >
                          <Lock className="w-3.5 h-3.5 stroke-[2.5]" />
                        </button>
                        {/* Almost invisible TrueDepth front camera lens (iOS only) */}
                        <div
                          className="w-[14px] h-[14px] rounded-full flex items-center justify-center shrink-0 opacity-[0.14]"
                          style={{
                            background:
                              'radial-gradient(circle at 38% 34%, #111c36 0%, #05070e 60%, #000000 100%)',
                          }}
                        >
                          <div className="w-[2.5px] h-[2.5px] rounded-full bg-sky-200/20 -translate-x-[1px] -translate-y-[1px]" />
                        </div>
                      </motion.div>
                    ) : (
                      <motion.div
                        id="island_collapsed_widget"
                        key="collapsed"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.34, delay: 0.08, ease: IOS_GPU_EASE }}
                        className="absolute inset-0 flex justify-between items-center w-full h-full px-3"
                      >
                        {activeDelivery ? (
                          <div className="flex items-center justify-between w-full h-full text-[9px] font-mono select-none px-0.5">
                            <span className="text-amber-400 font-bold">&#128666; Trip</span>
                            <span className="text-emerald-400 font-extrabold">{activeDelivery.progress}%</span>
                          </div>
                        ) : (
                          <>
                            {isPlaying ? (
                              <div className="flex justify-between items-center w-full px-1">
                                <span className="w-2 h-2 rounded-full bg-rose-500 shadow-sm animate-pulse animate-duration-1000"></span>
                                <div className="flex gap-0.5 items-end h-2">
                                  <span className="w-0.5 h-2.5 bg-emerald-400 rounded-full animate-bounce"></span>
                                  <span className="w-0.5 h-1.5 bg-rose-500 rounded-full animate-bounce [animation-delay:0.15s]"></span>
                                </div>
                              </div>
                            ) : (
                              <div className="w-full h-full flex items-center justify-between pl-1.5 pr-0.5">
                                {/* Subtle hidden Face ID IR sensor */}
                                <div className="w-[8px] h-[8px] rounded-full bg-[#09090b] border border-white/[0.04] shrink-0" />
                                {/* Almost invisible TrueDepth front camera lens (iOS only) */}
                                <div
                                  className="w-[14px] h-[14px] rounded-full flex items-center justify-center shrink-0 opacity-[0.14]"
                                  style={{
                                    background:
                                      'radial-gradient(circle at 38% 34%, #111c36 0%, #05070e 60%, #000000 100%)',
                                  }}
                                >
                                  <div className="w-[2.5px] h-[2.5px] rounded-full bg-sky-200/20 -translate-x-[1px] -translate-y-[1px]" />
                                </div>
                              </div>
                            )}
                          </>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </div>
            )}

            {/* Android Pop-up Notifications & Transient System Toasts (replaces Dynamic Island on Android) */}
            {isAndroid && screenMode !== 'off' && (
              <AnimatePresence>
                {screenMode === 'unlocked' && activeIslandNotif ? (() => {
                  const nt = getNotificationType(activeIslandNotif.title);
                  return (
                    <motion.div
                      id="android_popup_notification"
                      key={activeIslandNotif.id}
                      initial={{ opacity: 0, y: -28, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -28, scale: 0.96 }}
                      transition={{ duration: 0.28, ease: IOS_GPU_EASE }}
                      onClick={() => dismissIslandNotification()}
                      className="absolute top-[44px] inset-x-3 z-[126] rounded-2xl bg-zinc-900/95 backdrop-blur-xl border border-white/15 px-3.5 py-2.5 flex items-center gap-3 shadow-[0_14px_32px_rgba(0,0,0,0.55)] cursor-pointer text-white"
                    >
                      <div className={`w-9 h-9 rounded-full font-black flex items-center justify-center text-xs shrink-0 shadow-sm font-sans ${nt.circleClass}`}>
                        {nt.symbol}
                      </div>
                      <div className="min-w-0 flex-1 text-left">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider leading-none truncate" style={{ color: nt.color }}>
                          {nt.appName}
                        </p>
                        <p className="text-[11.5px] font-medium text-white/95 line-clamp-2 mt-1 leading-snug">
                          {activeIslandNotif.body}
                        </p>
                      </div>
                    </motion.div>
                  );
                })() : (isScreenRecording ||
                  islandState === 'expanded-silent' ||
                  islandState === 'expanded-ring' ||
                  islandState === 'expanded-charging' ||
                  islandState === 'expanded-screenshot' ||
                  islandState === 'expanded-flashlight') ? (
                  <motion.div
                    id="android_system_toast"
                    key={isScreenRecording ? 'rec' : islandState}
                    initial={{ opacity: 0, y: -16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -16 }}
                    transition={{ duration: 0.22, ease: IOS_GPU_EASE }}
                    onClick={() => {
                      if (isScreenRecording) stopScreenRecording();
                    }}
                    className="absolute top-[44px] left-1/2 -translate-x-1/2 z-[126] rounded-full bg-zinc-900/95 border border-white/15 backdrop-blur-xl px-4 py-1.5 flex items-center gap-2 text-white text-[11px] font-semibold shadow-xl cursor-pointer whitespace-nowrap"
                  >
                    {isScreenRecording ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                        <span className="text-rose-400 font-bold">REC {formatRecDuration(recordingSeconds)}</span>
                        <span className="text-white/60 text-[10px]">· Tap to stop</span>
                      </>
                    ) : islandState === 'expanded-silent' ? (
                      <>
                        <BellOff className="w-3.5 h-3.5 text-rose-400" />
                        <span>Silent Mode On</span>
                      </>
                    ) : islandState === 'expanded-ring' ? (
                      <>
                        <Bell className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Ring Mode Active</span>
                      </>
                    ) : islandState === 'expanded-charging' ? (
                      <>
                        <Zap className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" />
                        <span>Charging · {battery.batteryLevel}%</span>
                      </>
                    ) : islandState === 'expanded-flashlight' ? (
                      <>
                        <Flashlight className="w-3.5 h-3.5 text-amber-300" />
                        <span>{isFlashlightOn ? 'Flashlight On' : 'Flashlight Off'}</span>
                      </>
                    ) : (
                      <span>Screenshot Saved</span>
                    )}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            )}

            {/* Core Embedded Operating System Screen Area */}
            <div
              className="flex-1 min-h-0 w-full h-full relative z-10 overflow-hidden rounded-[inherit] flex flex-col justify-between"
              id="active_app_viewport"
              style={{ borderRadius: 'inherit' }}
            >
              {children}
            </div>

            {/* Swipe Indicator Home Strip Capsule */}
            {activeApp !== null && screenMode === 'unlocked' && (
              <div
                id="home_indicator_trigger"
                onMouseDown={() => {
                  const timer = setTimeout(() => {
                    onHomeLongPress();
                  }, 600);
                  (window as any)._homeTimer = timer;
                }}
                onMouseUp={() => {
                  clearTimeout((window as any)._homeTimer);
                }}
                onTouchStart={() => {
                  const timer = setTimeout(() => {
                    onHomeLongPress();
                  }, 600);
                  (window as any)._homeTimer = timer;
                }}
                onTouchEnd={() => {
                  clearTimeout((window as any)._homeTimer);
                }}
                onClick={() => {
                  onHomeClick();
                }}
                className="absolute bottom-1.5 inset-x-0 h-6 flex items-center justify-center z-50 cursor-pointer active:scale-95 transition-all group"
                title="Hold to activate App Switcher, click to exit"
              >
                <div className="w-32 h-1.5 bg-white rounded-full group-hover:bg-zinc-200/90 shadow-xl transition-colors duration-250"></div>
              </div>
            )}

            {/* Lock Screen Overlay (instant zero-animation unmount on fingerprint unlock) */}
            {instantUnlockActive ? null : (
            <AnimatePresence>
              {screenMode === 'locked' && (
                <motion.div
                  id="ios_lock_screen"
                  key="ios_lock_screen"
                  initial={{ y: 0, opacity: 1 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: '-100%', opacity: 0.92 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 z-[75] flex flex-col justify-between pt-14 pb-5 px-6 text-white overflow-hidden"
                  style={getWallpaperStyle(wallpaper)}
                >
                  {/* Measured contrast scrim for Lock Screen legibility over any wallpaper */}
                  <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/25 to-black/50 pointer-events-none" />

                  {/* Right-edge Side Fingerprint quick-touch indicator for Android */}
                  {isGenericAndroid && androidHasSideFingerprint && fingerprintEnabled && (
                    <button
                      id="android_side_fingerprint_unlock_btn"
                      type="button"
                      onPointerDown={handleInstantFingerprintUnlock}
                      onClick={handleInstantFingerprintUnlock}
                      aria-label="Touch side fingerprint sensor to unlock instantly"
                      title="Touch side fingerprint to unlock instantly"
                      className={`absolute right-0 z-30 flex items-center gap-1 pl-2 pr-1 py-2.5 rounded-l-xl bg-emerald-500/25 hover:bg-emerald-500/40 backdrop-blur-md border-y border-l border-emerald-300/60 text-emerald-100 shadow-[0_0_16px_rgba(52,211,153,0.45)] cursor-pointer select-none ${
                        isModernShell ? 'top-[168px]' : 'top-[200px]'
                      }`}
                    >
                      <Fingerprint className="w-4 h-4 text-emerald-200" />
                    </button>
                  )}

                  {showPasscodeOnLock && (securityConfig.enabled || !securityConfig.faceId) ? (
                    <div
                      id="lock_screen_passcode_panel"
                      className="relative z-10 flex-1 flex flex-col items-center justify-between pt-4 pb-2 backdrop-blur-md"
                    >
                      {/* Passcode Prompt & Dots */}
                      <div className="w-full flex flex-col items-center text-center space-y-3 mt-4">
                        <Lock className="w-5 h-5 text-white/85" />
                        <div>
                          <h3 className="text-base font-semibold tracking-tight text-white">
                            {securityConfig.enabled && securityConfig.type === 'custom-alphanumeric'
                              ? 'Enter Alphanumeric Passcode'
                              : 'Enter Passcode'}
                          </h3>
                          {!securityConfig.enabled && !passcodeErrorMsg && (
                            <p className="text-[11px] font-medium text-white/70 mt-1">
                              Default PIN: 0000
                            </p>
                          )}
                          {passcodeErrorMsg && (
                            <p id="lock_passcode_error" className="text-xs font-medium text-rose-300 mt-1">
                              {passcodeErrorMsg}
                            </p>
                          )}
                        </div>

                        {securityConfig.enabled && securityConfig.type === 'custom-alphanumeric' ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              verifyEnteredPasscode(enteredPasscode);
                            }}
                            className="w-full max-w-[270px] space-y-3 pt-2"
                          >
                            <motion.div
                              key={passcodeShakeKey}
                              animate={passcodeShakeKey > 0 ? { x: [-8, 8, -6, 6, 0] } : {}}
                              transition={{ duration: 0.3 }}
                              className="relative"
                            >
                              <input
                                id="lock_alphanumeric_input"
                                type={showEnteredAlpha ? 'text' : 'password'}
                                value={enteredPasscode}
                                onChange={(e) => {
                                  if (passcodeErrorMsg) setPasscodeErrorMsg('');
                                  setEnteredPasscode(e.target.value.replace(/[^a-zA-Z0-9]/g, ''));
                                }}
                                autoFocus
                                placeholder="Passcode"
                                className="w-full bg-white/15 border border-white/30 rounded-2xl px-4 py-3 pr-10 text-center text-base font-mono font-semibold text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/60 backdrop-blur-md"
                              />
                              <button
                                type="button"
                                onClick={() => setShowEnteredAlpha(prev => !prev)}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white cursor-pointer"
                                aria-label="Toggle passcode visibility"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                            </motion.div>

                            <button
                              id="lock_alphanumeric_submit_btn"
                              type="submit"
                              className="w-full min-h-[44px] py-2.5 rounded-2xl bg-white text-zinc-900 font-bold text-sm hover:bg-white/90 active:scale-[0.98] transition cursor-pointer"
                            >
                              Unlock
                            </button>
                          </form>
                        ) : (
                          <motion.div
                            key={passcodeShakeKey}
                            animate={passcodeShakeKey > 0 ? { x: [-8, 8, -6, 6, 0] } : {}}
                            transition={{ duration: 0.3 }}
                            className="flex items-center justify-center gap-3.5 py-2 min-h-[28px]"
                          >
                            {securityConfig.enabled && securityConfig.type === 'custom-numeric' ? (
                              enteredPasscode.length === 0 ? (
                                <span className="text-xs text-white/60">Enter custom numeric PIN</span>
                              ) : (
                                Array.from({ length: Math.min(enteredPasscode.length, 14) }).map((_, idx) => (
                                  <span
                                    key={idx}
                                    className="w-3 h-3 rounded-full bg-white shadow-sm transition-all"
                                  />
                                ))
                              )
                            ) : (
                              Array.from({ length: securityConfig.enabled && securityConfig.type === '6-digit' ? 6 : 4 }).map((_, idx) => {
                                const filled = idx < enteredPasscode.length;
                                return (
                                  <span
                                    key={idx}
                                    className={`w-3.5 h-3.5 rounded-full border-2 border-white transition-all ${
                                      filled ? 'bg-white scale-110' : 'bg-transparent'
                                    }`}
                                  />
                                );
                              })
                            )}
                          </motion.div>
                        )}
                      </div>

                      {/* Numeric Keypad for 4-digit, 6-digit, and Custom Numeric */}
                      {(!securityConfig.enabled || securityConfig.type !== 'custom-alphanumeric') && (
                        <div className="w-full max-w-[260px] space-y-3" id="lock_numeric_keypad">
                          <div className="grid grid-cols-3 gap-3.5 place-items-center">
                            {[
                              { d: '1', sub: '' },
                              { d: '2', sub: 'ABC' },
                              { d: '3', sub: 'DEF' },
                              { d: '4', sub: 'GHI' },
                              { d: '5', sub: 'JKL' },
                              { d: '6', sub: 'MNO' },
                              { d: '7', sub: 'PQRS' },
                              { d: '8', sub: 'TUV' },
                              { d: '9', sub: 'WXYZ' }
                            ].map(k => (
                              <button
                                key={k.d}
                                id={`lock_keypad_digit_${k.d}`}
                                type="button"
                                onClick={() => handleNumericPadDigit(k.d)}
                                className="w-[66px] h-[66px] rounded-full bg-white/18 hover:bg-white/28 active:bg-white/40 backdrop-blur-md flex flex-col items-center justify-center transition cursor-pointer"
                              >
                                <span className="text-2xl font-normal leading-none tabular-nums">{k.d}</span>
                                {k.sub && (
                                  <span className="text-[8px] font-bold tracking-[0.16em] text-white/75 mt-0.5">
                                    {k.sub}
                                  </span>
                                )}
                              </button>
                            ))}

                            {/* Bottom Left: Custom Numeric OK or Empty spacer */}
                            {securityConfig.enabled && securityConfig.type === 'custom-numeric' ? (
                              <button
                                id="lock_custom_numeric_ok_btn"
                                type="button"
                                onClick={() => verifyEnteredPasscode(enteredPasscode)}
                                disabled={enteredPasscode.length === 0}
                                className="w-[66px] h-[66px] rounded-full bg-emerald-500/85 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold text-sm flex items-center justify-center transition cursor-pointer"
                              >
                                OK
                              </button>
                            ) : (
                              <div className="w-[66px] h-[66px]" />
                            )}

                            {/* Digit 0 */}
                            <button
                              id="lock_keypad_digit_0"
                              type="button"
                              onClick={() => handleNumericPadDigit('0')}
                              className="w-[66px] h-[66px] rounded-full bg-white/18 hover:bg-white/28 active:bg-white/40 backdrop-blur-md flex flex-col items-center justify-center transition cursor-pointer"
                            >
                              <span className="text-2xl font-normal leading-none tabular-nums">0</span>
                            </button>

                            {/* Delete */}
                            <button
                              id="lock_keypad_delete_btn"
                              type="button"
                              onClick={() => setEnteredPasscode(prev => prev.slice(0, -1))}
                              className="w-[66px] h-[66px] rounded-full hover:bg-white/15 active:bg-white/25 flex items-center justify-center text-white transition cursor-pointer"
                              aria-label="Delete digit"
                            >
                              <Delete className="w-6 h-6" />
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Footer action to return to Lock Clock / Face ID if Face ID enabled */}
                      <div className="w-full flex items-center justify-between px-3 pt-2">
                        <span className="text-xs font-medium text-white/50">Emergency</span>
                        {isSamsungZFold8 && fingerprintEnabled && (
                          <button
                            id="zfold_passcode_fingerprint_unlock_btn"
                            type="button"
                            onPointerDown={handleInstantFingerprintUnlock}
                            onClick={handleInstantFingerprintUnlock}
                            aria-label="Touch fingerprint sensor to unlock instantly"
                            title="Touch to unlock instantly"
                            className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-sky-300/80 shadow-[0_0_16px_rgba(56,189,248,0.5)] flex items-center justify-center text-sky-100 cursor-pointer select-none touch-none"
                          >
                            <Fingerprint className="w-5 h-5" />
                          </button>
                        )}
                        {securityConfig.faceId ? (
                          <button
                            id="lock_back_to_faceid_btn"
                            type="button"
                            onClick={() => {
                              setShowPasscodeOnLock(false);
                              setEnteredPasscode('');
                              setPasscodeErrorMsg('');
                            }}
                            className="text-xs font-semibold text-white/90 hover:text-white py-2 px-3 cursor-pointer"
                          >
                            {isAndroid ? 'Use Face Unlock' : 'Use Face ID'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEnteredPasscode('');
                              setPasscodeErrorMsg('');
                            }}
                            className="text-xs font-semibold text-white/80 hover:text-white py-2 px-3 cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Android Top-Center Face Unlock Icon (Image 5 layout: [ • • ] tapped -> 2s scan -> swipe up unlock) */}
                      {isAndroid && (
                        <div className="relative z-10 flex flex-col items-center pt-1 pb-0.5 shrink-0">
                          <button
                            id="android_face_unlock_btn"
                            type="button"
                            onClick={handlePadlockUnlockTrigger}
                            aria-label="Face Unlock"
                            title="Tap Face Unlock to scan and unlock"
                            className={`flex flex-col items-center gap-1 px-4 py-1.5 rounded-2xl cursor-pointer transition active:scale-95 focus:outline-none ${
                              androidFaceScanning ? 'bg-white/15 ring-1 ring-emerald-400/70' : 'hover:bg-white/10'
                            }`}
                          >
                            <motion.div
                              animate={androidFaceScanning ? { scale: [1, 1.12, 1], opacity: [0.85, 1, 0.85] } : undefined}
                              transition={androidFaceScanning ? { duration: 0.7, repeat: Infinity } : undefined}
                              className={androidFaceScanning ? 'text-emerald-300' : 'text-white/90'}
                            >
                              <svg
                                viewBox="0 0 36 28"
                                className="w-7 h-5.5"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.4"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M7 4H4a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h3" />
                                <path d="M29 4h3a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2h-3" />
                                <circle cx="13" cy="14" r="1.5" fill="currentColor" stroke="none" />
                                <circle cx="23" cy="14" r="1.5" fill="currentColor" stroke="none" />
                              </svg>
                            </motion.div>
                            {androidFaceScanning && (
                              <span className="text-[10px] font-semibold tracking-wide text-emerald-300">
                                Scanning face...
                              </span>
                            )}
                          </button>
                        </div>
                      )}

                      {/* Isolated Lock Screen Clock & Date Header */}
                      <LockScreenClockAndDate />

                      {/* Universal Lock Screen Notifications Center (scrollable) */}
                      <div
                        id="lock_screen_notifications_container"
                        className="relative z-10 flex-1 min-h-0 w-full mt-4 mb-3 overflow-y-auto scrollbar-none flex flex-col gap-2.5 px-0.5"
                      >
                        {lockNotifications.map((notif) => {
                          const isImgUrl =
                            !failedIconIds[notif.id] &&
                            /^(https?:\/\/|\/|data:|blob:)/i.test(notif.iconPath || '');
                          const fallbackMeta = getNotificationType(notif.appName || notif.title);
                          const isHolding = pressingNotifId === notif.id;
                          const showDistinctTitle =
                            Boolean(notif.title) &&
                            notif.title.trim().toLowerCase() !== notif.appName.trim().toLowerCase() &&
                            !notif.messagePreview.trim().toLowerCase().startsWith(notif.title.trim().toLowerCase());

                          return (
                            <div
                              key={notif.id}
                              id={`lock_notification_card_${notif.id}`}
                              data-notification-id={notif.id}
                              onMouseDown={(e) => {
                                if (e.button !== 0) return;
                                startLongPress(notif.id, e.clientX, e.clientY);
                              }}
                              onMouseUp={clearLongPressTimer}
                              onMouseLeave={clearLongPressTimer}
                              onTouchStart={(e) => {
                                const touch = e.touches[0];
                                startLongPress(notif.id, touch?.clientX, touch?.clientY);
                              }}
                              onTouchMove={(e) => {
                                const touch = e.touches[0];
                                if (touch && pressStartCoordsRef.current) {
                                  const dx = Math.abs(touch.clientX - pressStartCoordsRef.current.x);
                                  const dy = Math.abs(touch.clientY - pressStartCoordsRef.current.y);
                                  if (dx > 12 || dy > 12) clearLongPressTimer();
                                }
                              }}
                              onTouchEnd={clearLongPressTimer}
                              onTouchCancel={clearLongPressTimer}
                              onContextMenu={(e) => e.preventDefault()}
                              className={`relative overflow-hidden shrink-0 w-full rounded-[22px] bg-black/40 backdrop-blur-xl border border-white/20 px-3.5 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.28)] select-none cursor-pointer transition-transform duration-150 ${
                                isHolding ? 'scale-[0.97] border-rose-300/60 bg-black/55' : ''
                              }`}
                            >
                              {/* Top Row: App Icon left, App/Sender Name bold, Timestamp far right */}
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  {isImgUrl ? (
                                    <img
                                      src={notif.iconPath}
                                      alt={notif.appName}
                                      width={24}
                                      height={24}
                                      referrerPolicy="no-referrer"
                                      onError={() =>
                                        setFailedIconIds(prev => ({ ...prev, [notif.id]: true }))
                                      }
                                      className="w-6 h-6 rounded-lg object-contain shrink-0 shadow-sm pointer-events-none"
                                    />
                                  ) : (
                                    <div
                                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs shrink-0 shadow-sm ${fallbackMeta.circleClass}`}
                                    >
                                      {notif.iconPath && notif.iconPath.length <= 4
                                        ? notif.iconPath
                                        : fallbackMeta.symbol}
                                    </div>
                                  )}
                                  <span className="text-[12px] font-bold text-white truncate">
                                    {notif.appName}
                                  </span>
                                </div>
                                <LockScreenRelativeTime
                                  createdAt={notif.createdAt}
                                  fallback={notif.timestamp}
                                />
                              </div>

                              {/* Bottom Row: Message / Alert preview spanning card width */}
                              <div className="mt-1.5 w-full text-left">
                                {showDistinctTitle && (
                                  <p className="text-[11.5px] font-semibold text-white leading-snug truncate">
                                    {notif.title}
                                  </p>
                                )}
                                <p className="text-[11.5px] text-white/90 leading-snug break-words">
                                  {notif.messagePreview}
                                </p>
                              </div>

                              {/* 3-second long-press progress indicator */}
                              {isHolding && (
                                <motion.div
                                  initial={{ scaleX: 0 }}
                                  animate={{ scaleX: 1 }}
                                  transition={{ duration: 3, ease: 'linear' }}
                                  style={{ transformOrigin: 'left center' }}
                                  className="absolute bottom-0 left-0 right-0 h-0.5 bg-rose-400/90 pointer-events-none"
                                />
                              )}
                            </div>
                          );
                        })}

                        {/* Subtle Clear All button at bottom when >= 1 notification exists */}
                        {lockNotifications.length > 0 && (
                          <div className="pt-1 pb-2 flex justify-center shrink-0">
                            <button
                              id="lock_clear_all_notifications_btn"
                              type="button"
                              onClick={() => {
                                clearLongPressTimer();
                                const cleared = clearAllSystemNotifications();
                                setLockNotifications(cleared);
                              }}
                              className="px-4 py-1.5 min-h-[32px] rounded-full bg-white/15 hover:bg-white/25 active:scale-95 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-white/90 transition cursor-pointer"
                            >
                              Clear All
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Bottom Lock Screen Actions */}
                      <div className="relative z-10 flex flex-col items-center gap-4 shrink-0">
                        {isSamsungZFold8 && fingerprintEnabled && (
                          <button
                            id="zfold_fingerprint_unlock_btn"
                            type="button"
                            onPointerDown={handleInstantFingerprintUnlock}
                            onClick={handleInstantFingerprintUnlock}
                            aria-label="Touch fingerprint sensor to unlock instantly"
                            title="Touch to unlock instantly"
                            className="w-16 h-16 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border-2 border-sky-300/80 shadow-[0_0_24px_rgba(56,189,248,0.55),inset_0_0_12px_rgba(255,255,255,0.2)] flex items-center justify-center text-white cursor-pointer select-none touch-none"
                          >
                            <Fingerprint className="w-8 h-8 text-sky-100 drop-shadow-[0_0_8px_rgba(125,211,252,0.85)]" />
                          </button>
                        )}

                        {securityConfig.enabled && (
                          <button
                            id="lock_open_passcode_btn"
                            type="button"
                            onClick={() => setShowPasscodeOnLock(true)}
                            className="px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-xs font-semibold text-white tracking-wide transition cursor-pointer"
                          >
                            Enter Passcode
                          </button>
                        )}

                        <div className="w-full flex items-center justify-between px-4">
                          <button
                            type="button"
                            onClick={toggleFlashlight}
                            aria-label="Flashlight"
                            className={`w-11 h-11 rounded-full backdrop-blur-md border flex items-center justify-center transition cursor-pointer ${
                              isFlashlightOn
                                ? 'bg-white text-zinc-900 border-white shadow-[0_0_16px_rgba(255,255,255,0.65)]'
                                : 'bg-black/35 border-white/15 text-white/90 hover:bg-black/50'
                            }`}
                          >
                            <Flashlight className="w-5 h-5" />
                          </button>

                          <button
                            id="lock_swipe_unlock_btn"
                            type="button"
                            onClick={handlePadlockUnlockTrigger}
                            className="flex flex-col items-center gap-1.5 cursor-pointer group"
                          >
                            <span className="text-[11px] font-medium text-white/80 group-hover:text-white transition">
                              {isSamsungZFold8 && fingerprintEnabled
                                ? 'Touch fingerprint to unlock'
                                : isGenericAndroid && androidHasSideFingerprint && fingerprintEnabled
                                  ? 'Touch side sensor to unlock'
                                  : isAndroid
                                    ? androidFaceScanning
                                      ? 'Unlocking...'
                                      : securityConfig.faceId
                                        ? 'Tap Face Unlock icon above to unlock'
                                        : 'Tap to unlock'
                                    : securityConfig.faceId
                                      ? 'Tap padlock to unlock with Face ID'
                                      : 'Tap to unlock'}
                            </span>
                            <div className="w-32 h-1.5 bg-white/90 rounded-full shadow" />
                          </button>

                          <button
                            type="button"
                            aria-label="Camera"
                            className="w-11 h-11 rounded-full bg-black/35 backdrop-blur-md border border-white/15 flex items-center justify-center text-white/90"
                          >
                            <Camera className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            )}

            {/* Lock Screen Passcode Gate for Settings & Calculator (returns to Lock Screen on cancel) */}
            <AppLockPrompt
              appId={screenMode === 'locked' ? lockedPendingAppId : null}
              onSuccess={(unlockedAppId) => {
                setLockedPendingAppId(null);
                setInstantUnlockActive(true);
                setScreenMode('unlocked');
                setIslandState('standard');
                if (onLaunchApp) onLaunchApp(unlockedAppId);
              }}
              onCancel={() => {
                setLockedPendingAppId(null);
              }}
            />

            {/* White Flash Overlay for Screenshot */}
            <AnimatePresence>
              {isFlashVisible && (
                <motion.div
                  id="screenshot_flash_overlay"
                  data-capture-ignore="true"
                  key="screenshot-flash"
                  initial={{ opacity: 1 }}
                  animate={{ opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  className="absolute inset-0 bg-white z-[250] pointer-events-none"
                />
              )}
            </AnimatePresence>

            {/* Bottom-Left Screenshot Mini-Thumbnail Preview (3 seconds) */}
            <AnimatePresence>
              {screenshotThumbUrl && screenMode !== 'off' && (
                <motion.button
                  id="screenshot_mini_thumbnail"
                  data-capture-ignore="true"
                  key="screenshot-thumb"
                  type="button"
                  onClick={() => {
                    if (thumbTimerRef.current) {
                      clearTimeout(thumbTimerRef.current);
                      thumbTimerRef.current = null;
                    }
                    setScreenshotThumbUrl(null);
                    revokeThumbnailUrl();
                  }}
                  initial={{ x: -110, opacity: 0, scale: 0.9 }}
                  animate={{ x: 0, opacity: 1, scale: 1 }}
                  exit={{ x: -110, opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.26, ease: IOS_GPU_EASE }}
                  title="Screenshot downloaded to device — tap to dismiss"
                  className="absolute bottom-6 left-3.5 z-[240] w-[74px] h-[156px] rounded-2xl overflow-hidden border-2 border-white/85 shadow-[0_14px_30px_rgba(0,0,0,0.65)] bg-black cursor-pointer ios-gpu-layer"
                >
                  <img
                    src={screenshotThumbUrl}
                    alt="Screenshot preview"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </motion.button>
              )}
            </AnimatePresence>

            {/* Non-blocking Notice Toast */}
            <AnimatePresence>
              {mediaNotice && screenMode !== 'off' && (
                <motion.div
                  data-capture-ignore="true"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 12 }}
                  className="absolute bottom-8 inset-x-6 z-[235] bg-zinc-900/90 border border-white/15 backdrop-blur-xl text-white text-xs font-medium text-center py-2.5 px-3.5 rounded-2xl shadow-xl pointer-events-none"
                >
                  {mediaNotice}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Low Power Mode 50% Screen Brightness Overlay */}
            {battery.lowPowerMode && screenMode !== 'off' && (
              <div
                id="lpm_brightness_overlay"
                className="absolute inset-0 bg-black/50 pointer-events-none z-[195] transition-opacity duration-200"
                aria-hidden="true"
              />
            )}

            {/* Flashlight Active Torch Glow Overlay */}
            {isFlashlightOn && (
              <div
                id="hardware_flashlight_glow"
                data-capture-ignore="true"
                className="absolute top-0 inset-x-0 h-28 bg-gradient-to-b from-amber-100/30 via-amber-50/10 to-transparent pointer-events-none z-[192]"
                aria-hidden="true"
              />
            )}

            {/* Screen Off (Pure Black OLED Screen) Overlay */}
            {screenMode === 'off' && (
              <div
                id="ios_screen_off_overlay"
                className="absolute inset-0 bg-black z-[200]"
                aria-label="Screen Off"
              />
            )}
          </div>
        </div>

        {/* Hardware CSS USB-C Charger Cable (Slides up to plug into bottom center of #iphone17_bezel) */}
        <AnimatePresence initial={false}>
          {battery.isCharging && (
            <motion.div
              id="hardware_charger_cable"
              key="usb-c-charger-cable"
              initial={
                wasInitiallyChargingRef.current && !hasInteractedCharging
                  ? false
                  : { y: 110, opacity: 0 }
              }
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 110, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 26 }}
              aria-label="Plugged-in Charger Cable"
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-10 flex flex-col items-center ${
                isModernShell ? 'top-[869px]' : 'top-[841px]'
              }`}
            >
              {/* Subtle metallic USB-C lip seated against bottom bezel port */}
              <div className="w-[16px] h-[4px] rounded-t-[2px] bg-gradient-to-r from-zinc-500 via-zinc-300 to-zinc-500 border-x border-t border-white/30" />
              {/* Molded USB-C Connector Plug Shell */}
              <div
                className="w-[24px] h-[28px] rounded-b-[6px] rounded-t-[2px] shadow-[0_6px_14px_rgba(0,0,0,0.65)] border border-black/25 relative overflow-hidden flex items-center justify-center"
                style={{
                  backgroundColor: battery.chargerCableColor,
                  backgroundImage:
                    'linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.28) 38%, rgba(0,0,0,0.12) 100%)',
                }}
              >
                <div className="w-1.5 h-3 rounded-full bg-black/15" />
              </div>
              {/* Tapered Strain Relief Collar */}
              <div
                className="w-[15px] h-[14px] rounded-b-[5px] border-x border-b border-black/20 shadow-sm"
                style={{
                  backgroundColor: battery.chargerCableColor,
                  backgroundImage:
                    'linear-gradient(90deg, rgba(0,0,0,0.25) 0%, rgba(255,255,255,0.22) 40%, rgba(0,0,0,0.18) 100%)',
                }}
              />
              {/* Cylindrical Cable Cord extending downwards */}
              <div
                className="w-[9px] h-[54px] rounded-b-full shadow-[0_8px_16px_rgba(0,0,0,0.55)]"
                style={{
                  backgroundColor: battery.chargerCableColor,
                  backgroundImage:
                    'linear-gradient(90deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.26) 42%, rgba(0,0,0,0.25) 100%)',
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
          </div>

          {/* BACK FACE OF IPHONE */}
          <div
            className={`absolute inset-0 w-full h-full ${use3DFlipStage ? '' : 'hidden pointer-events-none'}`}
            style={{
              transform: 'rotateY(180deg)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              pointerEvents: isShowingBack ? 'auto' : 'none',
            }}
          >
            <IPhoneBackView
              isIPhone17Pro={isIPhone17Pro || isIPhone18Pro}
              deviceModel={deviceModel}
              chassisColor={chassisColor}
              isFlashlightOn={isFlashlightOn}
              androidPhoneName={androidPhoneName}
              androidCameraType={androidCameraType}
              isUnfolded={isSamsungZFold8 && foldUnfolded}
              onFlipToFront={() => {
                setUse3DFlipStage(true);
                setIsShowingBack(false);
              }}
            />
          </div>
        </motion.div>
      </div>

      {/* Clean Flip-to-Front Return Control below the phone chassis when viewing the back */}
      <AnimatePresence>
        {isShowingBack && (
          <motion.button
            id="flip_phone_to_front_btn"
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.28, ease: IOS_GPU_EASE }}
            onClick={() => setIsShowingBack(false)}
            className={`mt-6 px-5 py-2.5 min-h-[44px] rounded-full bg-zinc-900/90 hover:bg-zinc-800 border ${sideFinish.flipBtnClass} text-xs font-semibold tracking-wide flex items-center gap-2 shadow-[0_10px_28px_rgba(0,0,0,0.55)] cursor-pointer active:scale-95 transition-transform`}
          >
            <RotateCw className={`w-3.5 h-3.5 ${sideFinish.flipIconClass}`} />
            <span>Flip Back to Screen</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
};
