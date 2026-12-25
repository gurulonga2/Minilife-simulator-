import React from 'react';
import {
  AndroidCameraType,
  DEFAULT_ANDROID_CAMERA_TYPE,
  DEFAULT_ANDROID_PHONE_NAME,
  DeviceModel,
  PhoneChassisColor,
} from '../lib/hardware';
import { AndroidCameraModulePreview } from './AndroidPreviews';

interface IPhoneBackViewProps {
  isIPhone17Pro: boolean;
  deviceModel?: DeviceModel;
  chassisColor?: PhoneChassisColor;
  isFlashlightOn?: boolean;
  androidPhoneName?: string;
  androidCameraType?: AndroidCameraType;
  isUnfolded?: boolean;
  onFlipToFront?: () => void;
}

interface BackColorPalette {
  btnLeftBg: string;
  btnRightBg: string;
  frameBg: string;
  frameShadow: string;
  topSheenBg: string;
  bottomSheenBg: string;
  antennaLeftBg: string;
  antennaRightBg: string;
  plateauBg: string;
  plateauShadow: string;
  lensRingBg: string;
  lensRingShadow: string;
  flashOuterRingShadow: string;
  micBevelBg: string;
  micHoleBg: string;
  micHoleShadow: string;
  glassPanelBg: string;
  glassPanelShadow: string;
  glassGrainBg: string;
  appleLogoStops: [string, string, string];
  appleLogoStroke: string;
}

const BACK_COLOR_PALETTES: Record<PhoneChassisColor, BackColorPalette> = {
  orange: {
    btnLeftBg: 'linear-gradient(90deg, #ffb475 0%, #e56d2a 55%, #b94410 100%)',
    btnRightBg: 'linear-gradient(270deg, #ffb475 0%, #e26a27 55%, #b6410e 100%)',
    frameBg:
      'linear-gradient(90deg, #c84f18 0%, #fa9f5e 3.2%, #f4863f 7.5%, #ea732e 24%, #e56b26 52%, #dc611e 82%, #d25617 93%, #f79754 97.2%, #b53f0c 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.85), inset 0 3px 5px rgba(255, 222, 188, 0.78), inset 0 -4px 8px rgba(130, 42, 6, 0.72), inset 2px 0 4px rgba(255, 210, 168, 0.5), inset -2px 0 5px rgba(125, 38, 6, 0.55)',
    topSheenBg:
      'linear-gradient(180deg, rgba(255, 224, 190, 0.42) 0%, rgba(255, 195, 145, 0.08) 55%, rgba(255,195,145,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(132, 42, 6, 0.42) 0%, rgba(160, 58, 12, 0.06) 60%, rgba(160,58,12,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(168, 60, 14, 0.72) 0%, rgba(196, 82, 28, 0.45) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(154, 52, 10, 0.75) 0%, rgba(188, 76, 24, 0.45) 100%)',
    plateauBg:
      'linear-gradient(142deg, #f38f4b 0%, #e77430 42%, #d86120 78%, #ca5217 100%)',
    plateauShadow:
      '2px 5px 14px rgba(102, 32, 4, 0.28), 5px 10px 24px rgba(96, 28, 4, 0.16), 0 1px 3px rgba(110, 36, 6, 0.22), inset 1.5px 2px 4px rgba(255, 222, 188, 0.58), inset -1.5px -2px 4px rgba(136, 44, 8, 0.3)',
    lensRingBg:
      'linear-gradient(138deg, #ffd1a6 0%, #f59452 24%, #df6927 56%, #b4410d 84%, #8f3008 100%)',
    lensRingShadow:
      '3px 6px 12px rgba(78, 22, 3, 0.46), 6px 10px 20px rgba(64, 18, 2, 0.24), 1px 2px 3px rgba(68, 20, 2, 0.32), inset 1.5px 1.5px 2px rgba(255, 232, 208, 0.76), inset -1.5px -1.5px 2.5px rgba(112, 34, 4, 0.58)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(92, 32, 6, 0.34), inset 0 -1px 2px rgba(255, 222, 192, 0.45), 0 0 0 0.75px rgba(154, 62, 16, 0.22)',
    micBevelBg:
      'linear-gradient(135deg, rgba(104, 34, 6, 0.55) 0%, rgba(162, 64, 18, 0.3) 48%, rgba(255, 208, 164, 0.72) 100%)',
    micHoleBg: '#120602',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.95), 0.5px 0.5px 0.8px rgba(255, 214, 174, 0.65)',
    glassPanelBg:
      'linear-gradient(172deg, #f88943 0%, #f37d35 46%, #eb722b 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(255, 214, 178, 0.36), inset 0 -1.5px 2px rgba(162, 58, 12, 0.25), 0 0 0 1px rgba(162, 58, 12, 0.28)',
    glassGrainBg:
      'radial-gradient(circle at 50% 35%, rgba(255, 200, 152, 0.14) 0%, rgba(255, 200, 152, 0) 68%)',
    appleLogoStops: ['#e8702b', '#df6521', '#d75d1b'],
    appleLogoStroke: 'rgba(255, 206, 168, 0.22)',
  },
  skyblue: {
    btnLeftBg: 'linear-gradient(90deg, #cbe9ff 0%, #73bdf6 55%, #3779b5 100%)',
    btnRightBg: 'linear-gradient(270deg, #cbe9ff 0%, #73bdf6 55%, #3779b5 100%)',
    frameBg:
      'linear-gradient(90deg, #3c7db8 0%, #a9dcff 3.2%, #86cbfb 7.5%, #6cbcf7 24%, #61b2f1 52%, #52a4e6 82%, #4495d8 93%, #9cd4fd 97.2%, #316ca5 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.85), inset 0 3px 5px rgba(224, 244, 255, 0.82), inset 0 -4px 8px rgba(24, 72, 120, 0.68), inset 2px 0 4px rgba(210, 238, 255, 0.55), inset -2px 0 5px rgba(24, 72, 120, 0.5)',
    topSheenBg:
      'linear-gradient(180deg, rgba(226, 246, 255, 0.45) 0%, rgba(176, 224, 255, 0.1) 55%, rgba(176,224,255,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(28, 78, 128, 0.38) 0%, rgba(45, 108, 166, 0.06) 60%, rgba(45,108,166,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(38, 92, 146, 0.68) 0%, rgba(62, 124, 184, 0.42) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(34, 84, 136, 0.72) 0%, rgba(58, 118, 178, 0.42) 100%)',
    plateauBg:
      'linear-gradient(142deg, #8ecffe 0%, #6cbbf6 42%, #52a4e6 78%, #4292d4 100%)',
    plateauShadow:
      '2px 5px 14px rgba(18, 58, 98, 0.25), 5px 10px 24px rgba(16, 52, 90, 0.14), 0 1px 3px rgba(20, 62, 106, 0.2), inset 1.5px 2px 4px rgba(232, 248, 255, 0.64), inset -1.5px -2px 4px rgba(32, 84, 138, 0.26)',
    lensRingBg:
      'linear-gradient(138deg, #dcf1ff 0%, #86cbfb 24%, #5aaee9 56%, #3179ba 84%, #21598f 100%)',
    lensRingShadow:
      '3px 6px 12px rgba(14, 46, 82, 0.44), 6px 10px 20px rgba(14, 46, 82, 0.22), 1px 2px 3px rgba(16, 48, 86, 0.3), inset 1.5px 1.5px 2px rgba(238, 250, 255, 0.8), inset -1.5px -1.5px 2.5px rgba(24, 66, 108, 0.52)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(28, 72, 116, 0.3), inset 0 -1px 2px rgba(226, 246, 255, 0.52), 0 0 0 0.75px rgba(46, 102, 156, 0.22)',
    micBevelBg:
      'linear-gradient(135deg, rgba(22, 60, 98, 0.55) 0%, rgba(44, 96, 148, 0.3) 48%, rgba(218, 242, 255, 0.76) 100%)',
    micHoleBg: '#081828',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.95), 0.5px 0.5px 0.8px rgba(218, 242, 255, 0.7)',
    glassPanelBg:
      'linear-gradient(172deg, #86cbfe 0%, #6dbcf8 46%, #5aaeec 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(224, 244, 255, 0.44), inset 0 -1.5px 2px rgba(34, 90, 145, 0.22), 0 0 0 1px rgba(42, 102, 160, 0.25)',
    glassGrainBg:
      'radial-gradient(circle at 50% 35%, rgba(222, 244, 255, 0.18) 0%, rgba(222, 244, 255, 0) 68%)',
    appleLogoStops: ['#59a9e8', '#4c9ce0', '#418fd2'],
    appleLogoStroke: 'rgba(218, 240, 255, 0.3)',
  },
  silver: {
    btnLeftBg: 'linear-gradient(90deg, #ffffff 0%, #d4d8df 55%, #8f96a2 100%)',
    btnRightBg: 'linear-gradient(270deg, #ffffff 0%, #d4d8df 55%, #8f96a2 100%)',
    frameBg:
      'linear-gradient(90deg, #8b919c 0%, #f5f7fa 3.2%, #e6e9ef 7.5%, #d6dbe3 24%, #cfd4dd 52%, #c5cbd5 82%, #b9c0cb 93%, #eef1f5 97.2%, #7d8490 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.82), inset 0 3px 5px rgba(255, 255, 255, 0.9), inset 0 -4px 8px rgba(86, 92, 104, 0.55), inset 2px 0 4px rgba(255, 255, 255, 0.72), inset -2px 0 5px rgba(86, 92, 104, 0.45)',
    topSheenBg:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.55) 0%, rgba(240, 243, 248, 0.12) 55%, rgba(240,243,248,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(96, 102, 114, 0.32) 0%, rgba(120, 126, 138, 0.05) 60%, rgba(120,126,138,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(112, 118, 128, 0.65) 0%, rgba(142, 148, 158, 0.38) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(102, 108, 118, 0.68) 0%, rgba(136, 142, 152, 0.38) 100%)',
    plateauBg:
      'linear-gradient(142deg, #f2f4f8 0%, #dee2ea 42%, #ced3dd 78%, #c0c6d1 100%)',
    plateauShadow:
      '2px 5px 14px rgba(48, 54, 66, 0.18), 5px 10px 24px rgba(48, 54, 66, 0.1), 0 1px 3px rgba(56, 62, 74, 0.15), inset 1.5px 2px 4px rgba(255, 255, 255, 0.78), inset -1.5px -2px 4px rgba(104, 112, 126, 0.24)',
    lensRingBg:
      'linear-gradient(138deg, #ffffff 0%, #e7eaf0 24%, #c2c8d3 56%, #949ba8 84%, #727986 100%)',
    lensRingShadow:
      '3px 6px 12px rgba(32, 36, 44, 0.34), 6px 10px 20px rgba(32, 36, 44, 0.18), 1px 2px 3px rgba(32, 36, 44, 0.22), inset 1.5px 1.5px 2px rgba(255, 255, 255, 0.92), inset -1.5px -1.5px 2.5px rgba(84, 90, 102, 0.45)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(72, 78, 90, 0.24), inset 0 -1px 2px rgba(255, 255, 255, 0.72), 0 0 0 0.75px rgba(136, 142, 154, 0.25)',
    micBevelBg:
      'linear-gradient(135deg, rgba(64, 70, 82, 0.55) 0%, rgba(110, 116, 128, 0.3) 48%, rgba(255, 255, 255, 0.88) 100%)',
    micHoleBg: '#16181d',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.95), 0.5px 0.5px 0.8px rgba(255, 255, 255, 0.82)',
    glassPanelBg:
      'linear-gradient(172deg, #f1f3f7 0%, #e5e8ef 46%, #d9dde6 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(255, 255, 255, 0.65), inset 0 -1.5px 2px rgba(112, 118, 132, 0.22), 0 0 0 1px rgba(126, 132, 146, 0.28)',
    glassGrainBg:
      'radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.26) 0%, rgba(255, 255, 255, 0) 68%)',
    appleLogoStops: ['#cfd5df', '#c2c8d4', '#b4bcc9'],
    appleLogoStroke: 'rgba(255, 255, 255, 0.45)',
  },
  lightgold: {
    btnLeftBg: 'linear-gradient(90deg, #fff9e6 0%, #d8c694 55%, #8a7848 100%)',
    btnRightBg: 'linear-gradient(270deg, #fff9e6 0%, #d8c694 55%, #8a7848 100%)',
    frameBg:
      'linear-gradient(90deg, #7f6d3d 0%, #f8f0d8 2.4%, #d6c598 5.2%, #f4ecd5 14%, #faf6e8 50%, #f3ebd3 86%, #d4c293 94.8%, #f8f0d6 97.6%, #776537 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.82), inset 0 2.5px 4px rgba(255, 252, 240, 0.92), inset 0 -3px 6px rgba(122, 104, 58, 0.55), inset 2px 0 3px rgba(255, 250, 232, 0.78), inset -2px 0 4px rgba(112, 94, 48, 0.5)',
    topSheenBg:
      'linear-gradient(180deg, rgba(255, 253, 245, 0.55) 0%, rgba(248, 242, 224, 0.12) 55%, rgba(248,242,224,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(126, 110, 68, 0.25) 0%, rgba(164, 148, 106, 0.04) 60%, rgba(164,148,106,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(146, 130, 88, 0.65) 0%, rgba(188, 172, 132, 0.35) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(138, 122, 80, 0.68) 0%, rgba(182, 166, 126, 0.35) 100%)',
    plateauBg:
      'linear-gradient(142deg, #fcfaf0 0%, #f6f0df 48%, #ede4cd 100%)',
    plateauShadow:
      '1px 5px 14px rgba(112, 98, 62, 0.18), 3px 9px 22px rgba(98, 84, 52, 0.1), inset 1.5px 2px 4px rgba(255, 255, 255, 0.94), inset -1px -1.5px 3px rgba(176, 162, 126, 0.28)',
    lensRingBg:
      'linear-gradient(138deg, #fffbe8 0%, #dfd0a2 24%, #b5a16a 56%, #7d6b3b 84%, #524522 100%)',
    lensRingShadow:
      '2px 5px 11px rgba(68, 56, 26, 0.42), 5px 9px 18px rgba(58, 48, 22, 0.2), inset 1.5px 1.5px 2px rgba(255, 252, 238, 0.92), inset -1.5px -1.5px 2.5px rgba(82, 68, 32, 0.5)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(108, 96, 66, 0.24), inset 0 -1px 2px rgba(255, 255, 255, 0.8), 0 0 0 0.75px rgba(170, 158, 126, 0.3)',
    micBevelBg:
      'linear-gradient(135deg, rgba(118, 108, 82, 0.48) 0%, rgba(168, 156, 126, 0.3) 48%, rgba(255, 255, 255, 0.88) 100%)',
    micHoleBg: '#3e3a32',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.8), 0.5px 0.5px 0.8px rgba(255, 255, 255, 0.85)',
    glassPanelBg:
      'linear-gradient(174deg, #fcf9f0 0%, #f7f2e3 48%, #f1ead6 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(255, 255, 255, 0.8), inset 0 -1.5px 2px rgba(164, 148, 108, 0.16), 0 0 0 1px rgba(154, 138, 96, 0.25)',
    glassGrainBg:
      'radial-gradient(circle at 50% 42%, rgba(255, 255, 255, 0.4) 0%, rgba(255, 252, 240, 0) 68%)',
    appleLogoStops: ['#ffffff', '#fdfcf7', '#f7f4eb'],
    appleLogoStroke: 'rgba(220, 212, 188, 0.28)',
  },
  cloudwhite: {
    btnLeftBg: 'linear-gradient(90deg, #ffffff 0%, #e4e8f0 55%, #a1a9b8 100%)',
    btnRightBg: 'linear-gradient(270deg, #ffffff 0%, #e4e8f0 55%, #a1a9b8 100%)',
    frameBg:
      'linear-gradient(90deg, #98a0ae 0%, #ffffff 2.4%, #dce1ea 5.2%, #f5f7fa 14%, #fcfdfe 50%, #f3f5f9 86%, #d9dee7 94.8%, #ffffff 97.6%, #8e96a4 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.8), inset 0 2.5px 4px rgba(255, 255, 255, 0.96), inset 0 -3px 6px rgba(108, 116, 132, 0.42), inset 2px 0 3px rgba(255, 255, 255, 0.86), inset -2px 0 4px rgba(104, 112, 128, 0.4)',
    topSheenBg:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.65) 0%, rgba(240, 244, 250, 0.14) 55%, rgba(240,244,250,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(124, 132, 148, 0.22) 0%, rgba(164, 172, 188, 0.04) 60%, rgba(164,172,188,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(132, 140, 154, 0.58) 0%, rgba(176, 184, 198, 0.32) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(124, 132, 146, 0.62) 0%, rgba(170, 178, 192, 0.32) 100%)',
    plateauBg:
      'linear-gradient(142deg, #ffffff 0%, #f5f7fb 48%, #ebeff6 100%)',
    plateauShadow:
      '1px 5px 14px rgba(74, 84, 102, 0.16), 3px 9px 22px rgba(74, 84, 102, 0.08), inset 1.5px 2px 4px rgba(255, 255, 255, 0.96), inset -1px -1.5px 3px rgba(160, 170, 188, 0.24)',
    lensRingBg:
      'linear-gradient(138deg, #ffffff 0%, #eceff5 24%, #c7cdd8 56%, #949ca9 84%, #6e7684 100%)',
    lensRingShadow:
      '2px 5px 11px rgba(42, 48, 60, 0.34), 5px 9px 18px rgba(42, 48, 60, 0.16), inset 1.5px 1.5px 2px rgba(255, 255, 255, 0.96), inset -1.5px -1.5px 2.5px rgba(84, 92, 106, 0.42)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(86, 94, 110, 0.22), inset 0 -1px 2px rgba(255, 255, 255, 0.85), 0 0 0 0.75px rgba(154, 162, 178, 0.28)',
    micBevelBg:
      'linear-gradient(135deg, rgba(84, 92, 108, 0.48) 0%, rgba(142, 150, 166, 0.28) 48%, rgba(255, 255, 255, 0.92) 100%)',
    micHoleBg: '#2b303a',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.82), 0.5px 0.5px 0.8px rgba(255, 255, 255, 0.88)',
    glassPanelBg:
      'linear-gradient(174deg, #fefeff 0%, #f6f8fc 48%, #edf1f7 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(255, 255, 255, 0.88), inset 0 -1.5px 2px rgba(148, 158, 176, 0.16), 0 0 0 1px rgba(156, 166, 184, 0.22)',
    glassGrainBg:
      'radial-gradient(circle at 50% 40%, rgba(255, 255, 255, 0.48) 0%, rgba(255, 255, 255, 0) 68%)',
    appleLogoStops: ['#ffffff', '#f8fafc', '#edf1f6'],
    appleLogoStroke: 'rgba(196, 204, 218, 0.34)',
  },
  spaceblack: {
    btnLeftBg: 'linear-gradient(90deg, #4b4d53 0%, #202226 55%, #090a0c 100%)',
    btnRightBg: 'linear-gradient(270deg, #4b4d53 0%, #202226 55%, #090a0c 100%)',
    frameBg:
      'linear-gradient(90deg, #090a0c 0%, #4b4d54 2.4%, #202226 5.4%, #2f3135 14%, #333539 50%, #2d2f33 86%, #1f2125 94.6%, #494b52 97.6%, #08090b 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.92), inset 0 2.5px 4px rgba(255, 255, 255, 0.26), inset 0 -4px 8px rgba(0, 0, 0, 0.9), inset 2px 0 3px rgba(255, 255, 255, 0.2), inset -2px 0 4px rgba(0, 0, 0, 0.85)',
    topSheenBg:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.03) 55%, rgba(255,255,255,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(0, 0, 0, 0.45) 0%, rgba(0, 0, 0, 0.06) 60%, rgba(0,0,0,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(16, 17, 20, 0.85) 0%, rgba(42, 44, 48, 0.5) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(14, 15, 18, 0.88) 0%, rgba(38, 40, 44, 0.5) 100%)',
    // Distinctly darker camera plateau than the lighter matte graphite back glass
    plateauBg:
      'linear-gradient(148deg, #181a1e 0%, #111317 48%, #0c0e11 100%)',
    plateauShadow:
      '0 6px 18px rgba(0, 0, 0, 0.52), 0 2px 6px rgba(0, 0, 0, 0.36), inset 0 1px 2px rgba(255, 255, 255, 0.14), inset 0 -1.5px 3px rgba(0, 0, 0, 0.72)',
    lensRingBg:
      'linear-gradient(138deg, #52555e 0%, #26282e 24%, #141519 56%, #08090b 84%, #030304 100%)',
    lensRingShadow:
      '2px 5px 12px rgba(0, 0, 0, 0.78), 5px 9px 18px rgba(0, 0, 0, 0.45), inset 1.2px 1.2px 2px rgba(255, 255, 255, 0.24), inset -1.2px -1.2px 2px rgba(0, 0, 0, 0.9)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(0, 0, 0, 0.55), inset 0 -1px 2px rgba(255, 255, 255, 0.18), 0 0 0 0.75px rgba(255, 255, 255, 0.1)',
    micBevelBg:
      'linear-gradient(135deg, rgba(6, 7, 8, 0.85) 0%, rgba(32, 34, 38, 0.45) 48%, rgba(120, 124, 134, 0.42) 100%)',
    micHoleBg: '#23252a',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.95), 0.5px 0.5px 0.8px rgba(255, 255, 255, 0.18)',
    // Lighter matte graphite/charcoal back body so camera bar is noticeably darker
    glassPanelBg:
      'linear-gradient(174deg, #3c3e42 0%, #323438 46%, #2a2c30 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(255, 255, 255, 0.12), inset 0 -1.5px 2px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(18, 19, 22, 0.7)',
    glassGrainBg:
      'radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 68%)',
    appleLogoStops: ['#16181c', '#101215', '#0b0c0e'],
    appleLogoStroke: 'rgba(255, 255, 255, 0.05)',
  },
  deserttitanium: {
    btnLeftBg: 'linear-gradient(90deg, #f2dfd0 0%, #c8a88d 55%, #846850 100%)',
    btnRightBg: 'linear-gradient(270deg, #f2dfd0 0%, #c8a88d 55%, #846850 100%)',
    frameBg:
      'linear-gradient(90deg, #8b6f57 0%, #f1e1d2 2.4%, #c7a98f 5.2%, #e6d2bf 14%, #eddcc9 50%, #e4cfbc 86%, #c5a68c 94.8%, #f1e0d0 97.6%, #826750 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.84), inset 0 2.5px 4px rgba(255, 248, 240, 0.9), inset 0 -3px 6px rgba(124, 96, 72, 0.52), inset 2px 0 3px rgba(252, 240, 228, 0.78), inset -2px 0 4px rgba(120, 92, 68, 0.48)',
    topSheenBg:
      'linear-gradient(180deg, rgba(255, 248, 242, 0.52) 0%, rgba(242, 225, 208, 0.1) 55%, rgba(242,225,208,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(132, 102, 78, 0.28) 0%, rgba(164, 134, 108, 0.05) 60%, rgba(164,134,108,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(146, 118, 94, 0.65) 0%, rgba(190, 162, 138, 0.35) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(138, 110, 86, 0.68) 0%, rgba(184, 156, 132, 0.35) 100%)',
    plateauBg:
      'linear-gradient(142deg, #f3e4d6 0%, #e7d4c2 48%, #d9c2ae 100%)',
    plateauShadow:
      '2px 5px 14px rgba(102, 78, 56, 0.22), 5px 10px 22px rgba(92, 70, 50, 0.12), inset 1.5px 2px 4px rgba(255, 250, 245, 0.88), inset -1.5px -2px 4px rgba(154, 126, 102, 0.28)',
    lensRingBg:
      'linear-gradient(138deg, #fff5ec 0%, #dec4ac 24%, #b39276 56%, #7d6048 84%, #543e2d 100%)',
    lensRingShadow:
      '2px 5px 11px rgba(66, 48, 32, 0.42), 5px 9px 18px rgba(56, 40, 26, 0.2), inset 1.5px 1.5px 2px rgba(255, 248, 240, 0.9), inset -1.5px -1.5px 2.5px rgba(82, 62, 46, 0.5)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(104, 82, 64, 0.26), inset 0 -1px 2px rgba(255, 248, 242, 0.78), 0 0 0 0.75px rgba(164, 138, 114, 0.28)',
    micBevelBg:
      'linear-gradient(135deg, rgba(110, 86, 66, 0.52) 0%, rgba(166, 138, 114, 0.3) 48%, rgba(255, 248, 242, 0.86) 100%)',
    micHoleBg: '#2e241b',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.86), 0.5px 0.5px 0.8px rgba(255, 248, 242, 0.82)',
    glassPanelBg:
      'radial-gradient(circle at 38% 28%, #f0e1d3 0%, #e4d0bd 48%, #d7bfaa 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(255, 248, 242, 0.72), inset 0 -1.5px 2px rgba(144, 116, 92, 0.22), 0 0 0 1px rgba(148, 120, 96, 0.24)',
    glassGrainBg:
      'radial-gradient(circle at 50% 40%, rgba(255, 248, 242, 0.24) 0%, rgba(255, 248, 242, 0) 68%)',
    appleLogoStops: ['#d4bda9', '#c7ae98', '#ba9f88'],
    appleLogoStroke: 'rgba(255, 246, 238, 0.32)',
  },
  naturaltitanium: {
    btnLeftBg: 'linear-gradient(90deg, #efeee9 0%, #b5b2a8 55%, #6e6c64 100%)',
    btnRightBg: 'linear-gradient(270deg, #efeee9 0%, #b5b2a8 55%, #6e6c64 100%)',
    frameBg:
      'linear-gradient(90deg, #747269 0%, #edede7 2.4%, #b6b3aa 5.2%, #dad9d1 14%, #e2e1da 50%, #d8d7cf 86%, #b4b1a8 94.8%, #ecece6 97.6%, #6d6b62 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.84), inset 0 2.5px 4px rgba(255, 255, 250, 0.88), inset 0 -3px 6px rgba(88, 86, 78, 0.52), inset 2px 0 3px rgba(246, 246, 240, 0.74), inset -2px 0 4px rgba(84, 82, 74, 0.48)',
    topSheenBg:
      'linear-gradient(180deg, rgba(255, 255, 252, 0.52) 0%, rgba(236, 235, 228, 0.1) 55%, rgba(236,235,228,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(98, 96, 88, 0.28) 0%, rgba(132, 130, 122, 0.05) 60%, rgba(132,130,122,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(114, 112, 104, 0.65) 0%, rgba(154, 152, 144, 0.35) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(108, 106, 98, 0.68) 0%, rgba(148, 146, 138, 0.35) 100%)',
    plateauBg:
      'linear-gradient(142deg, #ebebe5 0%, #dcdbd3 48%, #cecdc4 100%)',
    plateauShadow:
      '2px 5px 14px rgba(62, 60, 52, 0.2), 5px 10px 22px rgba(62, 60, 52, 0.11), inset 1.5px 2px 4px rgba(255, 255, 252, 0.85), inset -1.5px -2px 4px rgba(122, 120, 112, 0.26)',
    lensRingBg:
      'linear-gradient(138deg, #fafaf7 0%, #d2d0c8 24%, #9c9990 56%, #6a6860 84%, #46443e 100%)',
    lensRingShadow:
      '2px 5px 11px rgba(42, 40, 34, 0.4), 5px 9px 18px rgba(42, 40, 34, 0.2), inset 1.5px 1.5px 2px rgba(255, 255, 250, 0.9), inset -1.5px -1.5px 2.5px rgba(68, 66, 58, 0.48)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(78, 76, 68, 0.26), inset 0 -1px 2px rgba(255, 255, 250, 0.78), 0 0 0 0.75px rgba(134, 132, 124, 0.28)',
    micBevelBg:
      'linear-gradient(135deg, rgba(74, 72, 64, 0.52) 0%, rgba(128, 126, 118, 0.3) 48%, rgba(255, 255, 250, 0.86) 100%)',
    micHoleBg: '#22211e',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.88), 0.5px 0.5px 0.8px rgba(255, 255, 250, 0.82)',
    glassPanelBg:
      'radial-gradient(circle at 38% 28%, #e6e5df 0%, #d7d6ce 48%, #c9c8bf 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(255, 255, 250, 0.7), inset 0 -1.5px 2px rgba(114, 112, 104, 0.22), 0 0 0 1px rgba(124, 122, 114, 0.24)',
    glassGrainBg:
      'radial-gradient(circle at 50% 40%, rgba(255, 255, 250, 0.24) 0%, rgba(255, 255, 250, 0) 68%)',
    appleLogoStops: ['#bebdb4', '#b1b0a7', '#a4a399'],
    appleLogoStroke: 'rgba(255, 255, 250, 0.34)',
  },
  whitetitanium: {
    btnLeftBg: 'linear-gradient(90deg, #ffffff 0%, #dee2ea 55%, #9ca3af 100%)',
    btnRightBg: 'linear-gradient(270deg, #ffffff 0%, #dee2ea 55%, #9ca3af 100%)',
    frameBg:
      'linear-gradient(90deg, #989fa9 0%, #ffffff 2.4%, #dce0e8 5.2%, #f4f5f8 14%, #fcfcfd 50%, #f2f4f7 86%, #d8dce4 94.8%, #ffffff 97.6%, #8d949e 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.8), inset 0 2.5px 4px rgba(255, 255, 255, 0.96), inset 0 -3px 6px rgba(108, 116, 130, 0.42), inset 2px 0 3px rgba(255, 255, 255, 0.86), inset -2px 0 4px rgba(104, 112, 126, 0.4)',
    topSheenBg:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.65) 0%, rgba(240, 244, 250, 0.14) 55%, rgba(240,244,250,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(124, 132, 148, 0.22) 0%, rgba(164, 172, 188, 0.04) 60%, rgba(164,172,188,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(132, 140, 154, 0.58) 0%, rgba(176, 184, 198, 0.32) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(124, 132, 146, 0.62) 0%, rgba(170, 178, 192, 0.32) 100%)',
    plateauBg:
      'linear-gradient(142deg, #ffffff 0%, #f5f6f9 48%, #ebedf2 100%)',
    plateauShadow:
      '2px 5px 14px rgba(74, 84, 102, 0.16), 4px 8px 20px rgba(74, 84, 102, 0.09), inset 1.5px 2px 4px rgba(255, 255, 255, 0.96), inset -1.5px -2px 4px rgba(160, 170, 188, 0.22)',
    lensRingBg:
      'linear-gradient(138deg, #ffffff 0%, #eceff5 24%, #c7cdd8 56%, #949ca9 84%, #6e7684 100%)',
    lensRingShadow:
      '2px 5px 11px rgba(42, 48, 60, 0.34), 5px 9px 18px rgba(42, 48, 60, 0.16), inset 1.5px 1.5px 2px rgba(255, 255, 255, 0.96), inset -1.5px -1.5px 2.5px rgba(84, 92, 106, 0.42)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(86, 94, 110, 0.22), inset 0 -1px 2px rgba(255, 255, 255, 0.85), 0 0 0 0.75px rgba(154, 162, 178, 0.28)',
    micBevelBg:
      'linear-gradient(135deg, rgba(84, 92, 108, 0.48) 0%, rgba(142, 150, 166, 0.28) 48%, rgba(255, 255, 255, 0.92) 100%)',
    micHoleBg: '#2b303a',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.82), 0.5px 0.5px 0.8px rgba(255, 255, 255, 0.88)',
    glassPanelBg:
      'radial-gradient(circle at 38% 28%, #ffffff 0%, #f6f7fa 48%, #edeff4 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(255, 255, 255, 0.88), inset 0 -1.5px 2px rgba(148, 158, 176, 0.16), 0 0 0 1px rgba(156, 166, 184, 0.22)',
    glassGrainBg:
      'radial-gradient(circle at 50% 40%, rgba(255, 255, 255, 0.48) 0%, rgba(255, 255, 255, 0) 68%)',
    appleLogoStops: ['#eaecef', '#e1e4e9', '#d7dbe2'],
    appleLogoStroke: 'rgba(196, 204, 218, 0.34)',
  },
  blacktitanium: {
    btnLeftBg: 'linear-gradient(90deg, #52545b 0%, #24262b 55%, #0a0b0d 100%)',
    btnRightBg: 'linear-gradient(270deg, #52545b 0%, #24262b 55%, #0a0b0d 100%)',
    frameBg:
      'linear-gradient(90deg, #0b0c0e 0%, #52545c 2.4%, #24262b 5.4%, #36383e 14%, #3c3e44 50%, #34363c 86%, #222429 94.6%, #50525a 97.6%, #0a0b0d 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.92), inset 0 2.5px 4px rgba(255, 255, 255, 0.24), inset 0 -4px 8px rgba(0, 0, 0, 0.9), inset 2px 0 3px rgba(255, 255, 255, 0.18), inset -2px 0 4px rgba(0, 0, 0, 0.85)',
    topSheenBg:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.03) 55%, rgba(255,255,255,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(0, 0, 0, 0.45) 0%, rgba(0, 0, 0, 0.06) 60%, rgba(0,0,0,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(16, 17, 20, 0.85) 0%, rgba(44, 46, 52, 0.5) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(14, 15, 18, 0.88) 0%, rgba(40, 42, 48, 0.5) 100%)',
    plateauBg:
      'linear-gradient(148deg, #2b2d32 0%, #1d1f23 48%, #15161a 100%)',
    plateauShadow:
      '2px 6px 18px rgba(0, 0, 0, 0.58), 0 2px 6px rgba(0, 0, 0, 0.4), inset 1px 1.5px 2.5px rgba(255, 255, 255, 0.14), inset -1.5px -1.5px 3px rgba(0, 0, 0, 0.72)',
    lensRingBg:
      'linear-gradient(138deg, #565962 0%, #282a30 24%, #16171b 56%, #090a0c 84%, #030304 100%)',
    lensRingShadow:
      '2px 5px 12px rgba(0, 0, 0, 0.78), 5px 9px 18px rgba(0, 0, 0, 0.45), inset 1.2px 1.2px 2px rgba(255, 255, 255, 0.24), inset -1.2px -1.2px 2px rgba(0, 0, 0, 0.9)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(0, 0, 0, 0.55), inset 0 -1px 2px rgba(255, 255, 255, 0.18), 0 0 0 0.75px rgba(255, 255, 255, 0.1)',
    micBevelBg:
      'linear-gradient(135deg, rgba(6, 7, 8, 0.85) 0%, rgba(32, 34, 38, 0.45) 48%, rgba(120, 124, 134, 0.42) 100%)',
    micHoleBg: '#23252a',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.95), 0.5px 0.5px 0.8px rgba(255, 255, 255, 0.18)',
    glassPanelBg:
      'radial-gradient(circle at 40% 30%, #54565c 0%, #44464b 48%, #36383c 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(255, 255, 255, 0.12), inset 0 -1.5px 2px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(18, 19, 22, 0.7)',
    glassGrainBg:
      'radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 68%)',
    appleLogoStops: ['#1b1c20', '#141518', '#0e0f11'],
    appleLogoStroke: 'rgba(255, 255, 255, 0.06)',
  },
  ultramarine: {
    btnLeftBg: 'linear-gradient(90deg, #b5c2ff 0%, #6476ef 55%, #2f3db5 100%)',
    btnRightBg: 'linear-gradient(270deg, #b5c2ff 0%, #6476ef 55%, #2f3db5 100%)',
    frameBg:
      'linear-gradient(90deg, #3240b8 0%, #99a8ff 3.2%, #7d8ef8 7.5%, #6d7ff3 24%, #6476ee 52%, #596be6 82%, #495ad6 93%, #90a0fd 97.2%, #2936a4 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.85), inset 0 3px 5px rgba(212, 220, 255, 0.8), inset 0 -4px 8px rgba(24, 34, 128, 0.68), inset 2px 0 4px rgba(196, 206, 255, 0.55), inset -2px 0 5px rgba(24, 34, 128, 0.5)',
    topSheenBg:
      'linear-gradient(180deg, rgba(216, 224, 255, 0.42) 0%, rgba(154, 170, 255, 0.08) 55%, rgba(154,170,255,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(28, 38, 132, 0.36) 0%, rgba(45, 58, 166, 0.06) 60%, rgba(45,58,166,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(42, 54, 162, 0.72) 0%, rgba(74, 88, 208, 0.42) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(38, 50, 154, 0.75) 0%, rgba(68, 82, 202, 0.42) 100%)',
    plateauBg:
      'linear-gradient(148deg, #4353e4 0%, #3443d4 50%, #2633b8 100%)',
    plateauShadow:
      '2px 6px 16px rgba(18, 24, 108, 0.38), 5px 10px 24px rgba(16, 22, 98, 0.2), inset 1.5px 2px 4px rgba(146, 160, 255, 0.55), inset -1.5px -2px 4px rgba(22, 30, 124, 0.42)',
    lensRingBg:
      'linear-gradient(138deg, #a6b4ff 0%, #5869ee 24%, #3545cf 56%, #202d9e 84%, #151e73 100%)',
    lensRingShadow:
      '2px 5px 12px rgba(12, 18, 86, 0.55), 4px 8px 16px rgba(10, 16, 74, 0.3), inset 1.2px 1.2px 2px rgba(180, 192, 255, 0.65), inset -1.2px -1.2px 2px rgba(18, 24, 96, 0.65)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(32, 44, 138, 0.32), inset 0 -1px 2px rgba(214, 222, 255, 0.5), 0 0 0 0.75px rgba(68, 82, 212, 0.26)',
    micBevelBg:
      'linear-gradient(135deg, rgba(16, 24, 104, 0.62) 0%, rgba(42, 54, 168, 0.35) 48%, rgba(166, 180, 255, 0.7) 100%)',
    micHoleBg: '#0c124a',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.92), 0.5px 0.5px 0.8px rgba(178, 190, 255, 0.65)',
    glassPanelBg:
      'linear-gradient(172deg, #8e9df8 0%, #7d8ef3 48%, #6d7eeb 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(208, 216, 255, 0.44), inset 0 -1.5px 2px rgba(42, 54, 168, 0.24), 0 0 0 1px rgba(56, 68, 190, 0.26)',
    glassGrainBg:
      'radial-gradient(circle at 50% 35%, rgba(208, 216, 255, 0.16) 0%, rgba(208, 216, 255, 0) 68%)',
    appleLogoStops: ['#5c6de4', '#5061da', '#4555cf'],
    appleLogoStroke: 'rgba(182, 194, 255, 0.25)',
  },
  teal: {
    btnLeftBg: 'linear-gradient(90deg, #b8ece7 0%, #5cb5ae 55%, #1d645f 100%)',
    btnRightBg: 'linear-gradient(270deg, #b8ece7 0%, #5cb5ae 55%, #1d645f 100%)',
    frameBg:
      'linear-gradient(90deg, #216e68 0%, #aee8e2 3.2%, #86d3cc 7.5%, #75c6bf 24%, #6abcb5 52%, #5cb0a9 82%, #4c9f98 93%, #a2e2dc 97.2%, #195b56 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.85), inset 0 3px 5px rgba(220, 250, 246, 0.8), inset 0 -4px 8px rgba(14, 72, 68, 0.66), inset 2px 0 4px rgba(204, 244, 240, 0.55), inset -2px 0 5px rgba(14, 72, 68, 0.48)',
    topSheenBg:
      'linear-gradient(180deg, rgba(220, 250, 246, 0.44) 0%, rgba(164, 228, 222, 0.1) 55%, rgba(164,228,222,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(18, 78, 74, 0.34) 0%, rgba(36, 118, 112, 0.06) 60%, rgba(36,118,112,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(24, 96, 90, 0.68) 0%, rgba(56, 148, 140, 0.38) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(20, 88, 82, 0.72) 0%, rgba(50, 142, 134, 0.38) 100%)',
    plateauBg:
      'linear-gradient(148deg, #1b7878 0%, #136062 50%, #0b494b 100%)',
    plateauShadow:
      '2px 6px 16px rgba(8, 52, 52, 0.38), 5px 10px 24px rgba(6, 46, 46, 0.2), inset 1.5px 2px 4px rgba(134, 222, 218, 0.42), inset -1.5px -2px 4px rgba(6, 44, 44, 0.45)',
    lensRingBg:
      'linear-gradient(138deg, #8edbd6 0%, #2b8b8a 24%, #136061 56%, #0a4244 84%, #052c2d 100%)',
    lensRingShadow:
      '2px 5px 12px rgba(4, 38, 38, 0.55), 4px 8px 16px rgba(4, 34, 34, 0.28), inset 1.2px 1.2px 2px rgba(176, 238, 234, 0.55), inset -1.2px -1.2px 2px rgba(4, 34, 34, 0.65)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(24, 92, 88, 0.28), inset 0 -1px 2px rgba(220, 250, 246, 0.55), 0 0 0 0.75px rgba(48, 136, 130, 0.26)',
    micBevelBg:
      'linear-gradient(135deg, rgba(6, 48, 48, 0.62) 0%, rgba(24, 96, 96, 0.35) 48%, rgba(154, 226, 222, 0.68) 100%)',
    micHoleBg: '#062829',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.92), 0.5px 0.5px 0.8px rgba(164, 232, 228, 0.6)',
    glassPanelBg:
      'linear-gradient(172deg, #98dad7 0%, #86ceca 48%, #75c1bd 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(218, 248, 244, 0.46), inset 0 -1.5px 2px rgba(28, 102, 98, 0.22), 0 0 0 1px rgba(42, 128, 122, 0.24)',
    glassGrainBg:
      'radial-gradient(circle at 50% 35%, rgba(218, 248, 244, 0.18) 0%, rgba(218, 248, 244, 0) 68%)',
    appleLogoStops: ['#5aaea9', '#4fa39e', '#449792'],
    appleLogoStroke: 'rgba(186, 238, 234, 0.26)',
  },
  pink: {
    btnLeftBg: 'linear-gradient(90deg, #ffd1ee 0%, #e474bc 55%, #8f2d6c 100%)',
    btnRightBg: 'linear-gradient(270deg, #ffd1ee 0%, #e474bc 55%, #8f2d6c 100%)',
    frameBg:
      'linear-gradient(90deg, #993474 0%, #ffbbe6 3.2%, #f190cd 7.5%, #e97ec1 24%, #e273b9 52%, #d865ae 82%, #c9559f 93%, #ffb2e2 97.2%, #862964 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.85), inset 0 3px 5px rgba(255, 224, 244, 0.82), inset 0 -4px 8px rgba(114, 28, 82, 0.65), inset 2px 0 4px rgba(255, 212, 240, 0.56), inset -2px 0 5px rgba(110, 26, 78, 0.48)',
    topSheenBg:
      'linear-gradient(180deg, rgba(255, 226, 245, 0.45) 0%, rgba(246, 178, 220, 0.1) 55%, rgba(246,178,220,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(124, 34, 90, 0.34) 0%, rgba(168, 62, 128, 0.06) 60%, rgba(168,62,128,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(142, 46, 106, 0.66) 0%, rgba(198, 96, 160, 0.38) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(134, 40, 98, 0.7) 0%, rgba(190, 88, 152, 0.38) 100%)',
    plateauBg:
      'linear-gradient(148deg, #c2398a 0%, #a2226d 50%, #831555 100%)',
    plateauShadow:
      '2px 6px 16px rgba(96, 14, 62, 0.36), 5px 10px 24px rgba(84, 12, 54, 0.2), inset 1.5px 2px 4px rgba(255, 176, 224, 0.48), inset -1.5px -2px 4px rgba(84, 12, 54, 0.42)',
    lensRingBg:
      'linear-gradient(138deg, #ffbce6 0%, #cc4a97 24%, #9c2069 56%, #6e1047 84%, #4b082f 100%)',
    lensRingShadow:
      '2px 5px 12px rgba(72, 10, 46, 0.52), 4px 8px 16px rgba(64, 8, 40, 0.28), inset 1.2px 1.2px 2px rgba(255, 206, 236, 0.62), inset -1.2px -1.2px 2px rgba(68, 10, 44, 0.62)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(138, 42, 100, 0.28), inset 0 -1px 2px rgba(255, 224, 244, 0.56), 0 0 0 0.75px rgba(184, 72, 140, 0.25)',
    micBevelBg:
      'linear-gradient(135deg, rgba(84, 14, 56, 0.62) 0%, rgba(146, 36, 100, 0.35) 48%, rgba(255, 182, 228, 0.68) 100%)',
    micHoleBg: '#3a0826',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.92), 0.5px 0.5px 0.8px rgba(255, 192, 232, 0.62)',
    glassPanelBg:
      'linear-gradient(172deg, #f3a6d8 0%, #ec92cd 48%, #e37ec1 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(255, 220, 242, 0.48), inset 0 -1.5px 2px rgba(154, 48, 114, 0.22), 0 0 0 1px rgba(174, 62, 132, 0.24)',
    glassGrainBg:
      'radial-gradient(circle at 50% 35%, rgba(255, 220, 242, 0.18) 0%, rgba(255, 220, 242, 0) 68%)',
    appleLogoStops: ['#da6cb3', '#ce5ca5', '#c14d98'],
    appleLogoStroke: 'rgba(255, 200, 236, 0.28)',
  },
  white: {
    btnLeftBg: 'linear-gradient(90deg, #ffffff 0%, #dde2ea 55%, #9ca4b2 100%)',
    btnRightBg: 'linear-gradient(270deg, #ffffff 0%, #dde2ea 55%, #9ca4b2 100%)',
    frameBg:
      'linear-gradient(90deg, #98a0ae 0%, #ffffff 2.4%, #dce1ea 5.2%, #f5f7fa 14%, #fcfdfe 50%, #f3f5f9 86%, #d9dee7 94.8%, #ffffff 97.6%, #8e96a4 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.8), inset 0 2.5px 4px rgba(255, 255, 255, 0.96), inset 0 -3px 6px rgba(108, 116, 132, 0.42), inset 2px 0 3px rgba(255, 255, 255, 0.86), inset -2px 0 4px rgba(104, 112, 128, 0.4)',
    topSheenBg:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.65) 0%, rgba(240, 244, 250, 0.14) 55%, rgba(240,244,250,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(124, 132, 148, 0.22) 0%, rgba(164, 172, 188, 0.04) 60%, rgba(164,172,188,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(132, 140, 154, 0.58) 0%, rgba(176, 184, 198, 0.32) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(124, 132, 146, 0.62) 0%, rgba(170, 178, 192, 0.32) 100%)',
    plateauBg:
      'linear-gradient(148deg, #edf0f5 0%, #dee2ea 50%, #cfd5e0 100%)',
    plateauShadow:
      '2px 5px 14px rgba(74, 84, 102, 0.18), 4px 8px 20px rgba(74, 84, 102, 0.1), inset 1.5px 2px 4px rgba(255, 255, 255, 0.94), inset -1.5px -2px 4px rgba(148, 158, 176, 0.26)',
    lensRingBg:
      'linear-gradient(138deg, #ffffff 0%, #e4e8f0 24%, #bfc6d2 56%, #8e96a4 84%, #68707e 100%)',
    lensRingShadow:
      '2px 5px 11px rgba(42, 48, 60, 0.34), 5px 9px 18px rgba(42, 48, 60, 0.16), inset 1.5px 1.5px 2px rgba(255, 255, 255, 0.96), inset -1.5px -1.5px 2.5px rgba(84, 92, 106, 0.42)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(86, 94, 110, 0.22), inset 0 -1px 2px rgba(255, 255, 255, 0.85), 0 0 0 0.75px rgba(154, 162, 178, 0.28)',
    micBevelBg:
      'linear-gradient(135deg, rgba(84, 92, 108, 0.48) 0%, rgba(142, 150, 166, 0.28) 48%, rgba(255, 255, 255, 0.92) 100%)',
    micHoleBg: '#2b303a',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.82), 0.5px 0.5px 0.8px rgba(255, 255, 255, 0.88)',
    glassPanelBg:
      'linear-gradient(174deg, #fcfdfe 0%, #f5f7fa 48%, #edf0f5 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(255, 255, 255, 0.88), inset 0 -1.5px 2px rgba(148, 158, 176, 0.16), 0 0 0 1px rgba(156, 166, 184, 0.22)',
    glassGrainBg:
      'radial-gradient(circle at 50% 40%, rgba(255, 255, 255, 0.48) 0%, rgba(255, 255, 255, 0) 68%)',
    appleLogoStops: ['#e8ebf1', '#dfe3ea', '#d6dbe3'],
    appleLogoStroke: 'rgba(196, 204, 218, 0.34)',
  },
  black: {
    btnLeftBg: 'linear-gradient(90deg, #4b4d53 0%, #202226 55%, #090a0c 100%)',
    btnRightBg: 'linear-gradient(270deg, #4b4d53 0%, #202226 55%, #090a0c 100%)',
    frameBg:
      'linear-gradient(90deg, #090a0c 0%, #4b4d54 2.4%, #202226 5.4%, #2f3135 14%, #333539 50%, #2d2f33 86%, #1f2125 94.6%, #494b52 97.6%, #08090b 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.92), inset 0 2.5px 4px rgba(255, 255, 255, 0.24), inset 0 -4px 8px rgba(0, 0, 0, 0.9), inset 2px 0 3px rgba(255, 255, 255, 0.18), inset -2px 0 4px rgba(0, 0, 0, 0.85)',
    topSheenBg:
      'linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.03) 55%, rgba(255,255,255,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(0, 0, 0, 0.45) 0%, rgba(0, 0, 0, 0.06) 60%, rgba(0,0,0,0) 100%)',
    antennaLeftBg:
      'linear-gradient(90deg, rgba(16, 17, 20, 0.85) 0%, rgba(42, 44, 48, 0.5) 100%)',
    antennaRightBg:
      'linear-gradient(270deg, rgba(14, 15, 18, 0.88) 0%, rgba(38, 40, 44, 0.5) 100%)',
    plateauBg:
      'linear-gradient(148deg, #1a1c20 0%, #111317 50%, #0b0c0f 100%)',
    plateauShadow:
      '2px 6px 18px rgba(0, 0, 0, 0.58), 0 2px 6px rgba(0, 0, 0, 0.4), inset 1px 1.5px 2px rgba(255, 255, 255, 0.14), inset -1.5px -2px 3px rgba(0, 0, 0, 0.72)',
    lensRingBg:
      'linear-gradient(138deg, #4b4e57 0%, #22242a 24%, #121317 56%, #07080a 84%, #030304 100%)',
    lensRingShadow:
      '2px 5px 12px rgba(0, 0, 0, 0.78), 5px 9px 18px rgba(0, 0, 0, 0.45), inset 1.2px 1.2px 2px rgba(255, 255, 255, 0.22), inset -1.2px -1.2px 2px rgba(0, 0, 0, 0.9)',
    flashOuterRingShadow:
      'inset 0 1.5px 3px rgba(0, 0, 0, 0.55), inset 0 -1px 2px rgba(255, 255, 255, 0.18), 0 0 0 0.75px rgba(255, 255, 255, 0.1)',
    micBevelBg:
      'linear-gradient(135deg, rgba(6, 7, 8, 0.85) 0%, rgba(32, 34, 38, 0.45) 48%, rgba(120, 124, 134, 0.42) 100%)',
    micHoleBg: '#23252a',
    micHoleShadow:
      'inset 0 0.8px 1.2px rgba(0,0,0,0.95), 0.5px 0.5px 0.8px rgba(255, 255, 255, 0.18)',
    glassPanelBg:
      'linear-gradient(174deg, #393b40 0%, #303236 46%, #282a2e 100%)',
    glassPanelShadow:
      'inset 0 1.5px 2px rgba(255, 255, 255, 0.12), inset 0 -1.5px 2px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(18, 19, 22, 0.7)',
    glassGrainBg:
      'radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0) 68%)',
    appleLogoStops: ['#16181c', '#101215', '#0a0b0d'],
    appleLogoStroke: 'rgba(255, 255, 255, 0.05)',
  },
  blue: {
    btnLeftBg: 'linear-gradient(90deg, #60a5fa 0%, #2563eb 55%, #1d4ed8 100%)',
    btnRightBg: 'linear-gradient(270deg, #60a5fa 0%, #2563eb 55%, #1d4ed8 100%)',
    frameBg:
      'linear-gradient(90deg, #1e3a8a 0%, #60a5fa 3%, #3b82f6 8%, #2563eb 50%, #1d4ed8 92%, #60a5fa 97%, #172554 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.88), inset 0 2.5px 4px rgba(191, 219, 254, 0.65), inset 0 -4px 8px rgba(15, 23, 42, 0.72)',
    topSheenBg: 'linear-gradient(180deg, rgba(191, 219, 254, 0.35) 0%, transparent 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(15, 23, 42, 0.38) 0%, transparent 100%)',
    antennaLeftBg: 'linear-gradient(90deg, rgba(30, 58, 138, 0.7) 0%, transparent 100%)',
    antennaRightBg: 'linear-gradient(270deg, rgba(30, 58, 138, 0.7) 0%, transparent 100%)',
    plateauBg: 'linear-gradient(148deg, #1e40af 0%, #1d4ed8 100%)',
    plateauShadow: '0 6px 18px rgba(0,0,0,0.4)',
    lensRingBg: 'linear-gradient(138deg, #93c5fd 0%, #2563eb 56%, #1e3a8a 100%)',
    lensRingShadow: '2px 5px 12px rgba(0,0,0,0.55)',
    flashOuterRingShadow: 'inset 0 1.5px 3px rgba(0,0,0,0.3)',
    micBevelBg: 'rgba(30, 58, 138, 0.6)',
    micHoleBg: '#0b1120',
    micHoleShadow: 'inset 0 0.8px 1.2px rgba(0,0,0,0.9)',
    glassPanelBg: 'linear-gradient(172deg, #2b62d9 0%, #2452c0 50%, #1c429f 100%)',
    glassPanelShadow: 'inset 0 1.5px 2px rgba(191, 219, 254, 0.35), 0 0 0 1px rgba(30, 58, 138, 0.45)',
    glassGrainBg: 'radial-gradient(circle at 50% 35%, rgba(191, 219, 254, 0.14) 0%, transparent 68%)',
    appleLogoStops: ['#93c5fd', '#60a5fa', '#3b82f6'],
    appleLogoStroke: 'rgba(255,255,255,0.2)',
  },
  steel: {
    btnLeftBg: 'linear-gradient(90deg, #cbd5e1 0%, #64748b 55%, #334155 100%)',
    btnRightBg: 'linear-gradient(270deg, #cbd5e1 0%, #64748b 55%, #334155 100%)',
    frameBg:
      'linear-gradient(90deg, #334155 0%, #cbd5e1 3%, #94a3b8 8%, #64748b 50%, #475569 92%, #cbd5e1 97%, #1e293b 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.88), inset 0 2.5px 4px rgba(241, 245, 249, 0.55), inset 0 -4px 8px rgba(15, 23, 42, 0.72)',
    topSheenBg: 'linear-gradient(180deg, rgba(226, 232, 240, 0.32) 0%, transparent 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(15, 23, 42, 0.38) 0%, transparent 100%)',
    antennaLeftBg: 'linear-gradient(90deg, rgba(51, 65, 85, 0.7) 0%, transparent 100%)',
    antennaRightBg: 'linear-gradient(270deg, rgba(51, 65, 85, 0.7) 0%, transparent 100%)',
    plateauBg: 'linear-gradient(148deg, #475569 0%, #334155 100%)',
    plateauShadow: '0 6px 18px rgba(0,0,0,0.45)',
    lensRingBg: 'linear-gradient(138deg, #cbd5e1 0%, #475569 56%, #1e293b 100%)',
    lensRingShadow: '2px 5px 12px rgba(0,0,0,0.55)',
    flashOuterRingShadow: 'inset 0 1.5px 3px rgba(0,0,0,0.35)',
    micBevelBg: 'rgba(51, 65, 85, 0.6)',
    micHoleBg: '#0f172a',
    micHoleShadow: 'inset 0 0.8px 1.2px rgba(0,0,0,0.9)',
    glassPanelBg: 'linear-gradient(172deg, #7c8b9e 0%, #64748b 50%, #475569 100%)',
    glassPanelShadow: 'inset 0 1.5px 2px rgba(241, 245, 249, 0.32), 0 0 0 1px rgba(30, 41, 59, 0.45)',
    glassGrainBg: 'radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.14) 0%, transparent 68%)',
    appleLogoStops: ['#e2e8f0', '#cbd5e1', '#94a3b8'],
    appleLogoStroke: 'rgba(255,255,255,0.22)',
  },
  darkred: {
    btnLeftBg: 'linear-gradient(90deg, #f87171 0%, #991b1b 55%, #450a0a 100%)',
    btnRightBg: 'linear-gradient(270deg, #f87171 0%, #991b1b 55%, #450a0a 100%)',
    frameBg:
      'linear-gradient(90deg, #450a0a 0%, #dc2626 3%, #991b1b 8%, #7f1d1d 50%, #6b1111 92%, #dc2626 97%, #3b0707 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.9), inset 0 2.5px 4px rgba(254, 202, 202, 0.48), inset 0 -4px 8px rgba(45, 5, 5, 0.78)',
    topSheenBg: 'linear-gradient(180deg, rgba(254, 202, 202, 0.28) 0%, transparent 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(45, 5, 5, 0.42) 0%, transparent 100%)',
    antennaLeftBg: 'linear-gradient(90deg, rgba(69, 10, 10, 0.7) 0%, transparent 100%)',
    antennaRightBg: 'linear-gradient(270deg, rgba(69, 10, 10, 0.7) 0%, transparent 100%)',
    plateauBg: 'linear-gradient(148deg, #7f1d1d 0%, #5c1010 100%)',
    plateauShadow: '0 6px 18px rgba(0,0,0,0.5)',
    lensRingBg: 'linear-gradient(138deg, #fca5a5 0%, #991b1b 56%, #450a0a 100%)',
    lensRingShadow: '2px 5px 12px rgba(0,0,0,0.6)',
    flashOuterRingShadow: 'inset 0 1.5px 3px rgba(0,0,0,0.38)',
    micBevelBg: 'rgba(69, 10, 10, 0.6)',
    micHoleBg: '#1c0505',
    micHoleShadow: 'inset 0 0.8px 1.2px rgba(0,0,0,0.9)',
    glassPanelBg: 'linear-gradient(172deg, #991b1b 0%, #7f1d1d 50%, #631212 100%)',
    glassPanelShadow: 'inset 0 1.5px 2px rgba(254, 202, 202, 0.26), 0 0 0 1px rgba(69, 10, 10, 0.55)',
    glassGrainBg: 'radial-gradient(circle at 50% 35%, rgba(254, 202, 202, 0.12) 0%, transparent 68%)',
    appleLogoStops: ['#fca5a5', '#ef4444', '#b91c1c'],
    appleLogoStroke: 'rgba(255,255,255,0.16)',
  },
  navyblue: {
    btnLeftBg: 'linear-gradient(90deg, #4b6cb7 0%, #1e325c 55%, #0c1730 100%)',
    btnRightBg: 'linear-gradient(270deg, #4b6cb7 0%, #1e325c 55%, #0c1730 100%)',
    frameBg:
      'linear-gradient(90deg, #0b152c 0%, #3b5998 3%, #223868 8%, #1a2d55 50%, #152447 92%, #3b5998 97%, #091124 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.9), inset 0 2.5px 4px rgba(191, 219, 254, 0.35), inset 0 -4px 8px rgba(5, 10, 24, 0.8)',
    topSheenBg: 'linear-gradient(180deg, rgba(147, 197, 253, 0.22) 0%, transparent 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(5, 10, 24, 0.45) 0%, transparent 100%)',
    antennaLeftBg: 'linear-gradient(90deg, rgba(15, 28, 58, 0.7) 0%, transparent 100%)',
    antennaRightBg: 'linear-gradient(270deg, rgba(15, 28, 58, 0.7) 0%, transparent 100%)',
    plateauBg: 'linear-gradient(148deg, #1b2f5a 0%, #101d3b 100%)',
    plateauShadow: '0 6px 18px rgba(0,0,0,0.52)',
    lensRingBg: 'linear-gradient(138deg, #60a5fa 0%, #1e3a8a 56%, #0f172a 100%)',
    lensRingShadow: '2px 5px 12px rgba(0,0,0,0.65)',
    flashOuterRingShadow: 'inset 0 1.5px 3px rgba(0,0,0,0.4)',
    micBevelBg: 'rgba(15, 28, 58, 0.6)',
    micHoleBg: '#060c1a',
    micHoleShadow: 'inset 0 0.8px 1.2px rgba(0,0,0,0.95)',
    glassPanelBg: 'linear-gradient(172deg, #253b6b 0%, #1a2d55 50%, #12203f 100%)',
    glassPanelShadow: 'inset 0 1.5px 2px rgba(147, 197, 253, 0.2), 0 0 0 1px rgba(10, 20, 44, 0.6)',
    glassGrainBg: 'radial-gradient(circle at 50% 35%, rgba(147, 197, 253, 0.1) 0%, transparent 68%)',
    appleLogoStops: ['#60a5fa', '#3b82f6', '#2563eb'],
    appleLogoStroke: 'rgba(255,255,255,0.14)',
  },
  ash: {
    btnLeftBg: 'linear-gradient(90deg, #e5e7eb 0%, #9ca3af 55%, #4b5563 100%)',
    btnRightBg: 'linear-gradient(270deg, #e5e7eb 0%, #9ca3af 55%, #4b5563 100%)',
    frameBg:
      'linear-gradient(90deg, #4b5563 0%, #e5e7eb 3%, #b6bcc6 8%, #9ca3af 50%, #828995 92%, #e5e7eb 97%, #374151 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.85), inset 0 2.5px 4px rgba(255, 255, 255, 0.68), inset 0 -4px 8px rgba(31, 41, 55, 0.65)',
    topSheenBg: 'linear-gradient(180deg, rgba(255, 255, 255, 0.36) 0%, transparent 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(31, 41, 55, 0.3) 0%, transparent 100%)',
    antennaLeftBg: 'linear-gradient(90deg, rgba(75, 85, 99, 0.65) 0%, transparent 100%)',
    antennaRightBg: 'linear-gradient(270deg, rgba(75, 85, 99, 0.65) 0%, transparent 100%)',
    plateauBg: 'linear-gradient(148deg, #9ca3af 0%, #6b7280 100%)',
    plateauShadow: '0 6px 18px rgba(0,0,0,0.34)',
    lensRingBg: 'linear-gradient(138deg, #f3f4f6 0%, #9ca3af 56%, #4b5563 100%)',
    lensRingShadow: '2px 5px 12px rgba(0,0,0,0.45)',
    flashOuterRingShadow: 'inset 0 1.5px 3px rgba(0,0,0,0.28)',
    micBevelBg: 'rgba(75, 85, 99, 0.6)',
    micHoleBg: '#1f2937',
    micHoleShadow: 'inset 0 0.8px 1.2px rgba(0,0,0,0.9)',
    glassPanelBg: 'linear-gradient(172deg, #b8bec7 0%, #9aa1ab 50%, #7d8490 100%)',
    glassPanelShadow: 'inset 0 1.5px 2px rgba(255, 255, 255, 0.42), 0 0 0 1px rgba(55, 65, 81, 0.36)',
    glassGrainBg: 'radial-gradient(circle at 50% 35%, rgba(255, 255, 255, 0.2) 0%, transparent 68%)',
    appleLogoStops: ['#e5e7eb', '#d1d5db', '#9ca3af'],
    appleLogoStroke: 'rgba(255,255,255,0.28)',
  },
  glacier: {
    btnLeftBg: 'linear-gradient(90deg, #ddeaf6 0%, #9ab4ce 55%, #657e98 100%)',
    btnRightBg: 'linear-gradient(270deg, #ddeaf6 0%, #9ab4ce 55%, #657e98 100%)',
    frameBg:
      'linear-gradient(90deg, #748da7 0%, #d4e3f1 3.2%, #bfd2e5 7.5%, #a8c0d8 24%, #9bb5cf 52%, #8faac5 82%, #829cb8 93%, #c9dbec 97.2%, #68819b 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.85), inset 0 3px 5px rgba(240, 248, 255, 0.85), inset 0 -4px 8px rgba(58, 82, 108, 0.55), inset 2px 0 4px rgba(235, 245, 255, 0.58), inset -2px 0 5px rgba(58, 82, 108, 0.48)',
    topSheenBg:
      'linear-gradient(180deg, rgba(242, 249, 255, 0.48) 0%, rgba(205, 224, 244, 0.08) 55%, rgba(205,224,244,0) 100%)',
    bottomSheenBg:
      'linear-gradient(0deg, rgba(64, 88, 114, 0.34) 0%, rgba(84, 108, 134, 0.05) 60%, rgba(84,108,134,0) 100%)',
    antennaLeftBg: 'linear-gradient(90deg, rgba(84, 108, 134, 0.6) 0%, rgba(114, 138, 164, 0.38) 100%)',
    antennaRightBg: 'linear-gradient(270deg, rgba(78, 102, 128, 0.64) 0%, rgba(110, 134, 160, 0.38) 100%)',
    plateauBg: 'linear-gradient(142deg, #c6d8ea 0%, #abc2da 44%, #95aec9 80%, #87a0bc 100%)',
    plateauShadow:
      '2px 5px 14px rgba(42, 64, 88, 0.25), 5px 10px 24px rgba(36, 56, 78, 0.14), inset 1.5px 2px 4px rgba(242, 249, 255, 0.7), inset -1.5px -2px 4px rgba(64, 86, 110, 0.24)',
    lensRingBg: 'linear-gradient(138deg, #ecf4fc 0%, #b3cae0 26%, #88a3be 58%, #5b738d 85%, #44596f 100%)',
    lensRingShadow:
      '3px 6px 12px rgba(28, 46, 66, 0.42), 6px 10px 20px rgba(28, 46, 66, 0.2), inset 1.5px 1.5px 2px rgba(248, 252, 255, 0.85), inset -1.5px -1.5px 2.5px rgba(46, 64, 84, 0.5)',
    flashOuterRingShadow: 'inset 0 1.5px 3px rgba(56, 78, 102, 0.3), inset 0 -1px 2px rgba(240, 248, 255, 0.55)',
    micBevelBg: 'linear-gradient(135deg, rgba(48, 68, 92, 0.55) 0%, rgba(232, 243, 252, 0.76) 100%)',
    micHoleBg: '#0c1622',
    micHoleShadow: 'inset 0 0.8px 1.2px rgba(0,0,0,0.95)',
    glassPanelBg: 'linear-gradient(172deg, #c1d5e8 0%, #a9c1d9 48%, #98b2cb 100%)',
    glassPanelShadow: 'inset 0 1.5px 2px rgba(240, 248, 255, 0.48), inset 0 -1.5px 2px rgba(68, 92, 116, 0.22), 0 0 0 1px rgba(80, 104, 128, 0.22)',
    glassGrainBg: 'radial-gradient(circle at 50% 35%, rgba(235, 245, 255, 0.16) 0%, rgba(235,245,255,0) 68%)',
    appleLogoStops: ['#d9e6f2', '#c3d4e6', '#a4bad0'],
    appleLogoStroke: 'rgba(255,255,255,0.34)',
  },
  burgundy: {
    btnLeftBg: 'linear-gradient(90deg, #a65479 0%, #632441 55%, #371022 100%)',
    btnRightBg: 'linear-gradient(270deg, #a65479 0%, #632441 55%, #371022 100%)',
    frameBg:
      'linear-gradient(90deg, #3c1226 0%, #99496e 3.2%, #7c3153 7.5%, #652341 24%, #5c1e3a 52%, #501932 82%, #44132a 93%, #8e4064 97.2%, #310d1e 100%)',
    frameShadow:
      '0 28px 80px rgba(0,0,0,0.9), inset 0 3px 5px rgba(235, 180, 206, 0.45), inset 0 -4px 8px rgba(30, 6, 18, 0.8), inset 2px 0 4px rgba(220, 160, 190, 0.35), inset -2px 0 5px rgba(26, 4, 15, 0.72)',
    topSheenBg: 'linear-gradient(180deg, rgba(240, 186, 212, 0.25) 0%, rgba(160, 82, 118, 0.05) 55%, rgba(0,0,0,0) 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(28, 5, 16, 0.55) 0%, rgba(0,0,0,0) 60%)',
    antennaLeftBg: 'linear-gradient(90deg, rgba(36, 8, 22, 0.8) 0%, rgba(72, 24, 46, 0.5) 100%)',
    antennaRightBg: 'linear-gradient(270deg, rgba(32, 6, 18, 0.82) 0%, rgba(68, 20, 42, 0.5) 100%)',
    plateauBg: 'linear-gradient(142deg, #742c4c 0%, #5b1e39 44%, #48152c 80%, #3d1024 100%)',
    plateauShadow:
      '2px 5px 14px rgba(20, 3, 10, 0.5), 5px 10px 24px rgba(15, 2, 8, 0.32), inset 1.5px 2px 4px rgba(225, 156, 188, 0.26), inset -1.5px -2px 4px rgba(28, 4, 14, 0.55)',
    lensRingBg: 'linear-gradient(138deg, #b8678b 0%, #7d3354 28%, #541b35 58%, #340e1f 86%, #230815 100%)',
    lensRingShadow:
      '3px 6px 12px rgba(14, 2, 8, 0.65), 6px 10px 20px rgba(14, 2, 8, 0.35), inset 1.5px 1.5px 2px rgba(235, 175, 202, 0.38), inset -1.5px -1.5px 2.5px rgba(22, 4, 12, 0.72)',
    flashOuterRingShadow: 'inset 0 1.5px 3px rgba(22, 4, 12, 0.55), inset 0 -1px 2px rgba(220, 158, 186, 0.22)',
    micBevelBg: 'linear-gradient(135deg, rgba(20, 4, 12, 0.7) 0%, rgba(180, 102, 138, 0.42) 100%)',
    micHoleBg: '#0c0307',
    micHoleShadow: 'inset 0 0.8px 1.2px rgba(0,0,0,0.95)',
    glassPanelBg: 'linear-gradient(172deg, #642240 0%, #521a33 48%, #441329 100%)',
    glassPanelShadow: 'inset 0 1.5px 2px rgba(225, 156, 188, 0.16), inset 0 -1.5px 2px rgba(22, 4, 12, 0.48), 0 0 0 1px rgba(38, 8, 22, 0.55)',
    glassGrainBg: 'radial-gradient(circle at 50% 35%, rgba(215, 135, 172, 0.1) 0%, rgba(0,0,0,0) 68%)',
    appleLogoStops: ['#47132b', '#3a0e22', '#2d0a1a'],
    appleLogoStroke: 'rgba(225, 156, 188, 0.18)',
  },
  lavender: {
    btnLeftBg: 'linear-gradient(90deg, #e5deef 0%, #bfb2d3 55%, #9586ad 100%)',
    btnRightBg: 'linear-gradient(270deg, #e5deef 0%, #bfb2d3 55%, #9586ad 100%)',
    frameBg: 'linear-gradient(145deg, #d7cee4 0%, #c6bad7 50%, #b5a7c8 100%)',
    frameShadow: '0 26px 70px rgba(0,0,0,0.75), inset 0 1px 2px rgba(255,255,255,0.75), inset 0 -2px 5px rgba(96,82,118,0.28)',
    topSheenBg: 'linear-gradient(180deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(110,96,134,0.2) 0%, rgba(0,0,0,0) 100%)',
    antennaLeftBg: 'rgba(130, 118, 150, 0.45)',
    antennaRightBg: 'rgba(130, 118, 150, 0.45)',
    plateauBg: 'linear-gradient(145deg, #d5cce2 0%, #bdb1cf 100%)',
    plateauShadow: '0 4px 12px rgba(72, 60, 92, 0.25), inset 0 1px 2px rgba(255,255,255,0.65)',
    lensRingBg: 'linear-gradient(145deg, #ece6f5 0%, #b7aacb 100%)',
    lensRingShadow: '0 2px 6px rgba(0,0,0,0.28)',
    flashOuterRingShadow: 'inset 0 1px 2px rgba(0,0,0,0.25)',
    micBevelBg: 'rgba(110,96,134,0.45)',
    micHoleBg: '#1b1624',
    micHoleShadow: 'inset 0 1px 2px rgba(0,0,0,0.8)',
    glassPanelBg: 'linear-gradient(172deg, #d6cde3 0%, #c6bad7 50%, #b7a9cb 100%)',
    glassPanelShadow: 'inset 0 1px 2px rgba(255,255,255,0.45)',
    glassGrainBg: 'none',
    appleLogoStops: ['#a495ba', '#8f7fa6', '#7a6a91'],
    appleLogoStroke: 'rgba(255,255,255,0.25)',
  },
  graphite: {
    btnLeftBg: 'linear-gradient(90deg, #68707d 0%, #414752 55%, #23272e 100%)',
    btnRightBg: 'linear-gradient(270deg, #68707d 0%, #414752 55%, #23272e 100%)',
    frameBg: 'linear-gradient(145deg, #4b525d 0%, #3d434d 50%, #2f343c 100%)',
    frameShadow: '0 26px 70px rgba(0,0,0,0.85), inset 0 1px 2px rgba(255,255,255,0.2), inset 0 -2px 5px rgba(0,0,0,0.6)',
    topSheenBg: 'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0) 100%)',
    antennaLeftBg: 'rgba(25, 28, 34, 0.7)',
    antennaRightBg: 'rgba(25, 28, 34, 0.7)',
    plateauBg: 'linear-gradient(145deg, #525965 0%, #393f48 100%)',
    plateauShadow: '0 4px 12px rgba(0,0,0,0.45), inset 0 1px 2px rgba(255,255,255,0.18)',
    lensRingBg: 'linear-gradient(145deg, #6b7380 0%, #2a2f37 100%)',
    lensRingShadow: '0 2px 6px rgba(0,0,0,0.45)',
    flashOuterRingShadow: 'inset 0 1px 2px rgba(0,0,0,0.45)',
    micBevelBg: 'rgba(20,24,30,0.65)',
    micHoleBg: '#0b0d10',
    micHoleShadow: 'inset 0 1px 2px rgba(0,0,0,0.9)',
    glassPanelBg: 'linear-gradient(172deg, #4b525d 0%, #3e444e 50%, #323740 100%)',
    glassPanelShadow: 'inset 0 1px 2px rgba(255,255,255,0.1)',
    glassGrainBg: 'none',
    appleLogoStops: ['#666e7b', '#525965', '#3e444f'],
    appleLogoStroke: 'rgba(255,255,255,0.12)',
  },
  cream: {
    btnLeftBg: 'linear-gradient(90deg, #ffffff 0%, #e8e5de 55%, #cbc7be 100%)',
    btnRightBg: 'linear-gradient(270deg, #ffffff 0%, #e8e5de 55%, #cbc7be 100%)',
    frameBg: 'linear-gradient(145deg, #fdfcf9 0%, #f4f2ec 50%, #e7e4dc 100%)',
    frameShadow: '0 26px 70px rgba(0,0,0,0.7), inset 0 1px 2px rgba(255,255,255,0.95), inset 0 -2px 5px rgba(150,145,134,0.22)',
    topSheenBg: 'linear-gradient(180deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0) 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(160,154,142,0.16) 0%, rgba(0,0,0,0) 100%)',
    antennaLeftBg: 'rgba(182, 178, 168, 0.5)',
    antennaRightBg: 'rgba(182, 178, 168, 0.5)',
    plateauBg: 'linear-gradient(145deg, #fcfbf8 0%, #e9e6de 100%)',
    plateauShadow: '0 4px 12px rgba(105, 100, 90, 0.2), inset 0 1px 2px rgba(255,255,255,0.85)',
    lensRingBg: 'linear-gradient(145deg, #ffffff 0%, #d4d0c7 100%)',
    lensRingShadow: '0 2px 6px rgba(0,0,0,0.2)',
    flashOuterRingShadow: 'inset 0 1px 2px rgba(0,0,0,0.18)',
    micBevelBg: 'rgba(165,160,150,0.4)',
    micHoleBg: '#272522',
    micHoleShadow: 'inset 0 1px 2px rgba(0,0,0,0.75)',
    glassPanelBg: 'linear-gradient(172deg, #faf9f5 0%, #f1efe8 50%, #e6e3db 100%)',
    glassPanelShadow: 'inset 0 1px 2px rgba(255,255,255,0.6)',
    glassGrainBg: 'none',
    appleLogoStops: ['#ccc8be', '#b8b3a8', '#a39e92'],
    appleLogoStroke: 'rgba(255,255,255,0.4)',
  },
  pistachio: {
    btnLeftBg: 'linear-gradient(90deg, #e7efed 0%, #bccbc7 55%, #8fa39e 100%)',
    btnRightBg: 'linear-gradient(270deg, #e7efed 0%, #bccbc7 55%, #8fa39e 100%)',
    frameBg: 'linear-gradient(145deg, #d7e2df 0%, #c4d2ce 50%, #b1c2be 100%)',
    frameShadow: '0 26px 70px rgba(0,0,0,0.75), inset 0 1px 2px rgba(255,255,255,0.78), inset 0 -2px 5px rgba(82,102,97,0.25)',
    topSheenBg: 'linear-gradient(180deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0) 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(96,118,112,0.2) 0%, rgba(0,0,0,0) 100%)',
    antennaLeftBg: 'rgba(122, 142, 136, 0.45)',
    antennaRightBg: 'rgba(122, 142, 136, 0.45)',
    plateauBg: 'linear-gradient(145deg, #dce6e3 0%, #bdccc8 100%)',
    plateauShadow: '0 4px 12px rgba(58, 78, 72, 0.22), inset 0 1px 2px rgba(255,255,255,0.68)',
    lensRingBg: 'linear-gradient(145deg, #eef4f2 0%, #b4c5c0 100%)',
    lensRingShadow: '0 2px 6px rgba(0,0,0,0.24)',
    flashOuterRingShadow: 'inset 0 1px 2px rgba(0,0,0,0.22)',
    micBevelBg: 'rgba(100,120,114,0.45)',
    micHoleBg: '#161e1c',
    micHoleShadow: 'inset 0 1px 2px rgba(0,0,0,0.8)',
    glassPanelBg: 'linear-gradient(172deg, #d7e2df 0%, #c6d4d0 50%, #b4c5c0 100%)',
    glassPanelShadow: 'inset 0 1px 2px rgba(255,255,255,0.48)',
    glassGrainBg: 'none',
    appleLogoStops: ['#a4b8b2', '#8fa49e', '#7a908a'],
    appleLogoStroke: 'rgba(255,255,255,0.28)',
  },
  gold: {
    btnLeftBg: 'linear-gradient(90deg, #faf0d8 0%, #d4b87c 55%, #9c824a 100%)',
    btnRightBg: 'linear-gradient(270deg, #faf0d8 0%, #d4b87c 55%, #9c824a 100%)',
    frameBg: 'linear-gradient(145deg, #f3e4c3 0%, #e4cfa3 48%, #d2b987 100%)',
    frameShadow: '0 26px 70px rgba(0,0,0,0.8), inset 0 1px 2px rgba(255,250,235,0.8), inset 0 -2px 6px rgba(105,82,36,0.32)',
    topSheenBg: 'linear-gradient(180deg, rgba(255,250,236,0.42) 0%, rgba(255,255,255,0) 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(120,96,46,0.22) 0%, rgba(0,0,0,0) 100%)',
    antennaLeftBg: 'rgba(162, 134, 78, 0.5)',
    antennaRightBg: 'rgba(162, 134, 78, 0.5)',
    plateauBg: 'linear-gradient(145deg, #f6ead0 0%, #d7bf8e 100%)',
    plateauShadow: '0 5px 14px rgba(72, 54, 18, 0.28), inset 0 1px 2px rgba(255,252,240,0.72)',
    lensRingBg: 'linear-gradient(145deg, #fff6df 0%, #b89c62 100%)',
    lensRingShadow: '0 2px 6px rgba(0,0,0,0.28)',
    flashOuterRingShadow: 'inset 0 1px 2px rgba(0,0,0,0.25)',
    micBevelBg: 'rgba(140,116,64,0.48)',
    micHoleBg: '#1c170e',
    micHoleShadow: 'inset 0 1px 2px rgba(0,0,0,0.82)',
    glassPanelBg: 'linear-gradient(172deg, #f1e2c0 0%, #e1ca9c 50%, #cfB682 100%)',
    glassPanelShadow: 'inset 0 1px 2px rgba(255,250,232,0.52)',
    glassGrainBg: 'none',
    appleLogoStops: ['#c9b07e', '#b59b68', '#a08756'],
    appleLogoStroke: 'rgba(255,255,255,0.34)',
  },
  pacificblue: {
    btnLeftBg: 'linear-gradient(90deg, #7da1ba 0%, #3d637d 55%, #1e374a 100%)',
    btnRightBg: 'linear-gradient(270deg, #7da1ba 0%, #3d637d 55%, #1e374a 100%)',
    frameBg: 'linear-gradient(145deg, #4b6c84 0%, #36566d 50%, #244054 100%)',
    frameShadow: '0 26px 72px rgba(0,0,0,0.88), inset 0 1px 2px rgba(180,214,238,0.42), inset 0 -2px 6px rgba(12,24,34,0.55)',
    topSheenBg: 'linear-gradient(180deg, rgba(168,206,232,0.26) 0%, rgba(255,255,255,0) 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(14,28,40,0.35) 0%, rgba(0,0,0,0) 100%)',
    antennaLeftBg: 'rgba(96, 134, 160, 0.48)',
    antennaRightBg: 'rgba(96, 134, 160, 0.48)',
    plateauBg: 'linear-gradient(145deg, #52738c 0%, #2a475c 100%)',
    plateauShadow: '0 6px 16px rgba(6, 16, 24, 0.42), inset 0 1px 2px rgba(182,216,240,0.36)',
    lensRingBg: 'linear-gradient(145deg, #749bb5 0%, #284357 100%)',
    lensRingShadow: '0 2px 6px rgba(0,0,0,0.45)',
    flashOuterRingShadow: 'inset 0 1px 2px rgba(0,0,0,0.35)',
    micBevelBg: 'rgba(84,118,142,0.5)',
    micHoleBg: '#091016',
    micHoleShadow: 'inset 0 1px 2px rgba(0,0,0,0.9)',
    glassPanelBg: 'linear-gradient(172deg, #4b6c84 0%, #37576e 50%, #254155 100%)',
    glassPanelShadow: 'inset 0 1px 2px rgba(168,206,232,0.2)',
    glassGrainBg: 'none',
    appleLogoStops: ['#2b475c', '#20384a', '#172b3a'],
    appleLogoStroke: 'rgba(176,214,240,0.18)',
  },
  sierrablue: {
    btnLeftBg: 'linear-gradient(90deg, #dde9f4 0%, #9ab4cc 55%, #6a87a1 100%)',
    btnRightBg: 'linear-gradient(270deg, #dde9f4 0%, #9ab4cc 55%, #6a87a1 100%)',
    frameBg: 'linear-gradient(145deg, #bdd2e4 0%, #a2bcd3 50%, #8aa7c1 100%)',
    frameShadow: '0 26px 70px rgba(0,0,0,0.82), inset 0 1px 2px rgba(242,248,255,0.72), inset 0 -2px 6px rgba(56,78,98,0.32)',
    topSheenBg: 'linear-gradient(180deg, rgba(240,248,255,0.38) 0%, rgba(255,255,255,0) 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(64,88,110,0.24) 0%, rgba(0,0,0,0) 100%)',
    antennaLeftBg: 'rgba(112, 140, 166, 0.45)',
    antennaRightBg: 'rgba(112, 140, 166, 0.45)',
    plateauBg: 'linear-gradient(145deg, #c6daea 0%, #8faac3 100%)',
    plateauShadow: '0 5px 14px rgba(38, 56, 74, 0.28), inset 0 1px 2px rgba(246,251,255,0.68)',
    lensRingBg: 'linear-gradient(145deg, #e4eef7 0%, #7f9cb6 100%)',
    lensRingShadow: '0 2px 6px rgba(0,0,0,0.28)',
    flashOuterRingShadow: 'inset 0 1px 2px rgba(0,0,0,0.25)',
    micBevelBg: 'rgba(98,124,148,0.45)',
    micHoleBg: '#121c26',
    micHoleShadow: 'inset 0 1px 2px rgba(0,0,0,0.85)',
    glassPanelBg: 'linear-gradient(172deg, #bad0e2 0%, #a0bacf 50%, #89a5bf 100%)',
    glassPanelShadow: 'inset 0 1px 2px rgba(235,245,255,0.44)',
    glassGrainBg: 'none',
    appleLogoStops: ['#7a96af', '#6a869f', '#5a758d'],
    appleLogoStroke: 'rgba(255,255,255,0.28)',
  },
  alpinegreen: {
    btnLeftBg: 'linear-gradient(90deg, #9ab09e 0%, #5b7360 55%, #344738 100%)',
    btnRightBg: 'linear-gradient(270deg, #9ab09e 0%, #5b7360 55%, #344738 100%)',
    frameBg: 'linear-gradient(145deg, #687d6c 0%, #526756 50%, #3b4f3f 100%)',
    frameShadow: '0 26px 72px rgba(0,0,0,0.88), inset 0 1px 2px rgba(190,214,196,0.38), inset 0 -2px 6px rgba(18,28,20,0.52)',
    topSheenBg: 'linear-gradient(180deg, rgba(186,212,190,0.22) 0%, rgba(255,255,255,0) 100%)',
    bottomSheenBg: 'linear-gradient(0deg, rgba(18,28,20,0.34) 0%, rgba(0,0,0,0) 100%)',
    antennaLeftBg: 'rgba(116, 140, 120, 0.45)',
    antennaRightBg: 'rgba(116, 140, 120, 0.45)',
    plateauBg: 'linear-gradient(145deg, #6e8472 0%, #3f5443 100%)',
    plateauShadow: '0 6px 16px rgba(12, 20, 14, 0.4), inset 0 1px 2px rgba(196,220,200,0.32)',
    lensRingBg: 'linear-gradient(145deg, #8aa38e 0%, #3b4f3f 100%)',
    lensRingShadow: '0 2px 6px rgba(0,0,0,0.42)',
    flashOuterRingShadow: 'inset 0 1px 2px rgba(0,0,0,0.35)',
    micBevelBg: 'rgba(92,114,96,0.48)',
    micHoleBg: '#0c120d',
    micHoleShadow: 'inset 0 1px 2px rgba(0,0,0,0.88)',
    glassPanelBg: 'linear-gradient(172deg, #657a69 0%, #4e6352 50%, #394d3d 100%)',
    glassPanelShadow: 'inset 0 1px 2px rgba(182,208,186,0.18)',
    glassGrainBg: 'none',
    appleLogoStops: ['#405444', '#334637', '#28392c'],
    appleLogoStroke: 'rgba(190,214,196,0.18)',
  },
};

const CameraLens: React.FC<{
  size?: number;
  apertureSize?: number;
  ringBg: string;
  ringShadow: string;
}> = ({
  size = 92,
  apertureSize = 24,
  ringBg,
  ringShadow,
}) => {
  return (
    <div
      className="relative rounded-full flex items-center justify-center select-none"
      style={{
        width: size,
        height: size,
        background: ringBg,
        boxShadow: ringShadow,
        padding: 5.5,
      }}
    >
      {/* Fine dark machined titanium-black rim & undercut */}
      <div
        className="w-full h-full rounded-full flex items-center justify-center relative"
        style={{
          background:
            'linear-gradient(142deg, #27272b 0%, #111113 42%, #070709 100%)',
          boxShadow:
            '0 0 0 0.8px rgba(0,0,0,0.65), inset 0.8px 0.8px 1.2px rgba(255,255,255,0.16), inset -0.8px -0.8px 1.5px rgba(0,0,0,0.9)',
          padding: 2.5,
        }}
      >
        {/* Wide solid dark matte-black inner optical surround (~70-75% of lens diameter) */}
        <div
          className="w-full h-full rounded-full flex items-center justify-center relative"
          style={{
            background:
              'radial-gradient(circle at 46% 42%, #151518 0%, #0e0e11 58%, #09090b 100%)',
            boxShadow:
              'inset 0 1.5px 4px rgba(0,0,0,0.92), inset 0 0 0 1px rgba(255,255,255,0.03)',
          }}
        >
          {/* Subtle stepped matte baffle ring inside the dark housing */}
          <div
            className="rounded-full flex items-center justify-center relative"
            style={{
              width: '64%',
              height: '64%',
              background:
                'radial-gradient(circle at 48% 45%, #121215 0%, #0b0b0d 72%, #070709 100%)',
              boxShadow:
                'inset 0 0 0 0.8px rgba(255,255,255,0.035), 0 0 2px rgba(0,0,0,0.8)',
            }}
          >
            {/* Smaller recessed deep near-black optical glass pupil in dead center */}
            <div
              className="rounded-full flex items-center justify-center relative overflow-hidden"
              style={{
                width: apertureSize,
                height: apertureSize,
                background:
                  'radial-gradient(circle at 50% 50%, #0a0b12 0%, #040408 62%, #010102 100%)',
                boxShadow:
                  '0 0 0 1.5px #030304, inset 0 2px 5px rgba(0,0,0,0.98), inset 0 0 0 0.75px rgba(255,255,255,0.06)',
              }}
            >
              {/* Tiny subtle dark-purple / deep-blue upper-left AR glint */}
              <div
                className="absolute inset-0 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse 52% 38% at 34% 30%, rgba(78, 60, 142, 0.34) 0%, rgba(44, 68, 134, 0.22) 52%, transparent 82%)',
                }}
              />
              {/* Tiny subtle dark-purple / indigo lower-right counter AR glint */}
              <div
                className="absolute inset-0 rounded-full pointer-events-none"
                style={{
                  background:
                    'radial-gradient(ellipse 46% 34% at 72% 72%, rgba(90, 62, 138, 0.24) 0%, rgba(42, 62, 122, 0.14) 50%, transparent 80%)',
                }}
              />

              {/* Faint micro-iris in dead center */}
              <div
                className="rounded-full flex items-center justify-center relative"
                style={{
                  width: Math.max(10, Math.round(apertureSize * 0.46)),
                  height: Math.max(10, Math.round(apertureSize * 0.46)),
                  background:
                    'radial-gradient(circle at 46% 44%, #181d30 0%, #080a12 58%, #020204 100%)',
                  boxShadow:
                    '0 0 0 1px rgba(102, 118, 178, 0.14), inset 0 1px 2px rgba(0,0,0,0.95)',
                }}
              >
                {/* Dead-center dark aperture pinhole */}
                <div
                  className="rounded-full relative"
                  style={{
                    width: Math.max(4, Math.round(apertureSize * 0.2)),
                    height: Math.max(4, Math.round(apertureSize * 0.2)),
                    background: '#010103',
                  }}
                >
                  {/* Microscopic cool-indigo optical catchlight */}
                  <div
                    className="absolute rounded-full"
                    style={{
                      width: 2,
                      height: 2,
                      top: 0.5,
                      left: 0.5,
                      background: 'rgba(180, 200, 255, 0.42)',
                      filter: 'blur(0.3px)',
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const IPhoneBackView: React.FC<IPhoneBackViewProps> = ({
  isIPhone17Pro,
  deviceModel = isIPhone17Pro ? 'iPhone17Pro' : 'standard',
  chassisColor = 'orange',
  isFlashlightOn = false,
  androidPhoneName = DEFAULT_ANDROID_PHONE_NAME,
  androidCameraType = DEFAULT_ANDROID_CAMERA_TYPE,
  isUnfolded = false,
  onFlipToFront,
}) => {
  const isSamsungFold = deviceModel === 'samsungZFold8';
  const is18Pro = deviceModel === 'iPhone18Pro';
  const isAndroid = deviceModel === 'android';
  const isAir = deviceModel === 'iPhone17Air';
  const is12Or13Pro = deviceModel === 'iPhone12Pro' || deviceModel === 'iPhone13Pro';
  const is16Pro = deviceModel === 'iPhone16Pro';
  const is16Base = deviceModel === 'iPhone16' || deviceModel === 'iPhone16Plus';
  const isModernShell = deviceModel !== 'standard';
  const lensSize = isModernShell ? 104 : 98;
  const palette = BACK_COLOR_PALETTES[chassisColor] || BACK_COLOR_PALETTES.orange;
  const logoGradId = `iphoneBackAppleLogo_${deviceModel}_${chassisColor}`;
  const grainFilterId = `iphoneBackPlateauGrain_${deviceModel}_${chassisColor}`;
  const cleanAndroidName = androidPhoneName?.trim() || DEFAULT_ANDROID_PHONE_NAME;
  const isLightBack =
    chassisColor === 'white' ||
    chassisColor === 'whitetitanium' ||
    chassisColor === 'silver' ||
    chassisColor === 'cloudwhite' ||
    chassisColor === 'lightgold' ||
    chassisColor === 'ash' ||
    chassisColor === 'cream' ||
    chassisColor === 'lavender' ||
    chassisColor === 'pistachio' ||
    chassisColor === 'glacier';

  const cornerClass = isSamsungFold
    ? 'rounded-[16px]'
    : is18Pro
      ? 'rounded-[70px]'
      : isAndroid
        ? 'rounded-[46px]'
        : isModernShell
          ? 'rounded-[62px]'
          : 'rounded-[60px]';

  return (
    <div
      id="iphone17_back_chassis"
      data-device-model={deviceModel}
      data-chassis-color={chassisColor}
      className={`relative w-full h-full select-none overflow-visible ${cornerClass}`}
    >
      {/* Left Side Hardware Button (Power / Side Button mirrored on rear view) */}
      <div
        className="absolute -left-[4px] top-[31.5%] w-[4.5px] h-[94px] rounded-l-[3px] pointer-events-none"
        style={{
          background: palette.btnLeftBg,
          boxShadow: '-1.5px 0 4px rgba(0,0,0,0.45)',
        }}
      />

      {/* Right Side Hardware Buttons (Action only on iPhone + Volume Up + Volume Down mirrored on rear view) */}
      <div className="absolute -right-[4px] top-[19.5%] flex flex-col gap-3 pointer-events-none">
        {!isAndroid && !isSamsungFold && (
          <div
            className="w-[4.5px] h-[30px] rounded-r-[3px]"
            style={{
              background: palette.btnRightBg,
              boxShadow: '1.5px 0 4px rgba(0,0,0,0.45)',
            }}
          />
        )}
        <div
          className="w-[4.5px] h-[54px] rounded-r-[3px] mt-1"
          style={{
            background: palette.btnRightBg,
            boxShadow: '1.5px 0 4px rgba(0,0,0,0.45)',
          }}
        />
        <div
          className="w-[4.5px] h-[54px] rounded-r-[3px]"
          style={{
            background: palette.btnRightBg,
            boxShadow: '1.5px 0 4px rgba(0,0,0,0.45)',
          }}
        />
      </div>

      {/* Main Anodized Titanium / Aluminum / Android / Samsung Unibody Frame */}
      <div
        className={`relative w-full h-full overflow-hidden ${cornerClass}`}
        style={{
          background: palette.frameBg,
          boxShadow: palette.frameShadow,
        }}
      >
        {isSamsungFold ? (
          /* ============================================================
             SAMSUNG Z FOLD 8 REAR CHASSIS:
             - Squared book-style frame with vertical hinge seam
             - Vertical dual-camera pill module + LED flash underneath
             - When unfolded, left half is the clean hinge side & right half holds the camera
             ============================================================ */
          <div
            className="relative w-full h-full cursor-pointer"
            onClick={onFlipToFront}
            title="Tap to flip back to screen"
          >
            {/* Subtle satin top sheen */}
            <div className="absolute inset-0 pointer-events-none" style={{ background: palette.topSheenBg }} />

            {/* Unfolded Center Hinge Spine */}
            {isUnfolded && (
              <div
                className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[10px] pointer-events-none"
                style={{
                  background:
                    chassisColor === 'graphite'
                      ? 'linear-gradient(90deg, rgba(0,0,0,0.45) 0%, rgba(120,130,145,0.28) 50%, rgba(0,0,0,0.45) 100%)'
                      : 'linear-gradient(90deg, rgba(0,0,0,0.22) 0%, rgba(255,255,255,0.48) 50%, rgba(0,0,0,0.22) 100%)',
                }}
              />
            )}

            {/* Vertical Dual Camera Pill + LED Flash */}
            <div
              className={`absolute top-[40px] ${
                isUnfolded ? 'left-[54%]' : 'left-[36px]'
              } w-[76px] py-[14px] px-[10px] rounded-[38px] flex flex-col items-center gap-[12px]`}
              style={{
                background: palette.plateauBg,
                boxShadow: palette.plateauShadow,
              }}
            >
              {[0, 1].map((lensIdx) => (
                <div
                  key={lensIdx}
                  className="w-[54px] h-[54px] rounded-full flex items-center justify-center relative"
                  style={{
                    background: 'radial-gradient(circle at 38% 35%, #2a2e38 0%, #0d0f14 68%, #040507 100%)',
                    boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.18), 0 3px 8px rgba(0,0,0,0.45)',
                    border: '2.5px solid rgba(18,20,26,0.9)',
                  }}
                >
                  <div
                    className="w-[26px] h-[26px] rounded-full flex items-center justify-center"
                    style={{
                      background: 'radial-gradient(circle at 35% 35%, #1d2d52 0%, #080d1a 70%, #020305 100%)',
                    }}
                  >
                    <div className="w-[6px] h-[6px] rounded-full bg-sky-200/40 -translate-x-[3px] -translate-y-[3px]" />
                  </div>
                </div>
              ))}
              {/* Flash */}
              <div
                className="w-[20px] h-[20px] rounded-full mt-[2px] flex items-center justify-center transition-all"
                style={{
                  background: isFlashlightOn
                    ? 'radial-gradient(circle, #ffffff 0%, #fff4c2 65%, #f5c842 100%)'
                    : 'radial-gradient(circle at 35% 35%, #fffef5 0%, #e7dec1 65%, #c2b695 100%)',
                  boxShadow: isFlashlightOn
                    ? '0 0 26px 10px rgba(255,244,190,0.9), 0 0 60px 24px rgba(255,230,140,0.55)'
                    : palette.flashOuterRingShadow,
                }}
              />
            </div>

            {/* Subtle Folded Left Hinge Rail */}
            {!isUnfolded && (
              <div
                className="absolute inset-y-0 left-0 w-[10px] pointer-events-none"
                style={{
                  background:
                    chassisColor === 'graphite'
                      ? 'linear-gradient(90deg, #1b1e24 0%, #3d434d 100%)'
                      : 'linear-gradient(90deg, rgba(0,0,0,0.18) 0%, rgba(255,255,255,0.22) 100%)',
                }}
              />
            )}

            {/* Subtle Samsung wordmark */}
            <div
              className={`absolute bottom-[56px] ${
                isUnfolded ? 'left-[75%] -translate-x-1/2' : 'inset-x-0 flex justify-center'
              } pointer-events-none`}
            >
              <span
                className={`text-[12px] font-black tracking-[0.28em] uppercase ${
                  isLightBack ? 'text-zinc-500/75' : 'text-white/55'
                }`}
              >
                SAMSUNG
              </span>
            </div>
          </div>
        ) : isAndroid ? (
          /* ============================================================
             ANDROID REAR CHASSIS:
             - Custom Color Matte / Satin Back Panel
             - Selected Camera Module (cam1 - cam9)
             - Custom Phone Name (bottom-left vertical for side-brand styles, or centered bottom)
             ============================================================ */
          <>
            <div
              className="absolute inset-[4px] rounded-[42px] overflow-hidden"
              style={{
                background: palette.glassPanelBg,
                boxShadow: palette.glassPanelShadow,
              }}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: palette.glassGrainBg }}
              />
              {/* Subtle diagonal rib texture for cam6 (Tecno Pop 10 / Image 7) or matte finish */}
              {androidCameraType === 'cam6' && (
                <div
                  className="absolute inset-0 opacity-20 pointer-events-none"
                  style={{
                    backgroundImage:
                      'repeating-linear-gradient(-38deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 2px, transparent 2px, transparent 9px)',
                  }}
                />
              )}
            </div>

            <div
              className="absolute inset-x-0 top-0 h-10 pointer-events-none"
              style={{ background: palette.topSheenBg }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-10 pointer-events-none"
              style={{ background: palette.bottomSheenBg }}
            />

            {/* Selected Android Rear Camera Module */}
            <AndroidCameraModulePreview
              cameraType={androidCameraType}
              variant="chassis"
              isFlashlightOn={isFlashlightOn}
            />

            {/* Center Tap Area to Flip Back to Screen */}
            <button
              type="button"
              onClick={onFlipToFront}
              aria-label="Flip back to front screen"
              title="Tap to flip back to front screen"
              className="absolute inset-x-10 top-56 bottom-28 flex items-center justify-center cursor-pointer focus:outline-none group"
            >
              <span className="sr-only">Flip back to front screen</span>
            </button>

            {/* Phone Name Rendered on Back (side-bottom vertical for cam5/cam6 or bottom-center) */}
            {androidCameraType === 'cam5' || androidCameraType === 'cam6' ? (
              <button
                type="button"
                onClick={onFlipToFront}
                aria-label="Flip back to front screen"
                title="Tap to flip back to front screen"
                className="absolute left-[26px] bottom-[44px] origin-bottom-left -rotate-90 cursor-pointer focus:outline-none active:opacity-70"
              >
                <span
                  className={`text-[15px] font-bold tracking-[0.14em] uppercase whitespace-nowrap ${
                    isLightBack ? 'text-zinc-700/80' : 'text-white/75'
                  }`}
                >
                  {cleanAndroidName}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onFlipToFront}
                aria-label="Flip back to front screen"
                title="Tap to flip back to front screen"
                className="absolute bottom-[40px] inset-x-6 flex items-center justify-center cursor-pointer focus:outline-none active:scale-95 transition-transform"
              >
                <span
                  className={`text-[16px] font-extrabold tracking-[0.18em] uppercase text-center truncate ${
                    isLightBack ? 'text-zinc-700/85' : 'text-white/80'
                  }`}
                >
                  {cleanAndroidName}
                </span>
              </button>
            )}
          </>
        ) : is16Pro || is12Or13Pro ? (
          /* ============================================================
             iPHONE 16 PRO REAR CHASSIS:
             - Seamless textured matte back glass + centered Apple Logo
             - Top-left rounded-square triple-camera plateau
             - True Tone Flash (top-right), LiDAR + Mic pinhole (bottom-right)
             ============================================================ */
          <>
            <div
              className="absolute inset-[4px] rounded-[58px] overflow-hidden"
              style={{
                background: palette.glassPanelBg,
                boxShadow: palette.glassPanelShadow,
              }}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: palette.glassGrainBg }}
              />
            </div>

            {/* Subtle top & bottom metallic edge sheen highlights */}
            <div
              className="absolute inset-x-0 top-0 h-10 pointer-events-none"
              style={{ background: palette.topSheenBg }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-10 pointer-events-none"
              style={{ background: palette.bottomSheenBg }}
            />

            {/* 4 Subtle Flush Antenna Bands along outer titanium rails */}
            <div
              className="absolute left-0 top-[74px] w-[12px] h-[5px] pointer-events-none"
              style={{ background: palette.antennaLeftBg }}
            />
            <div
              className="absolute right-0 top-[74px] w-[12px] h-[5px] pointer-events-none"
              style={{ background: palette.antennaRightBg }}
            />
            <div
              className="absolute left-0 bottom-[82px] w-[12px] h-[5px] pointer-events-none"
              style={{ background: palette.antennaLeftBg }}
            />
            <div
              className="absolute right-0 bottom-[82px] w-[12px] h-[5px] pointer-events-none"
              style={{ background: palette.antennaRightBg }}
            />

            {/* Top-Left Rounded-Square Pro Triple Camera Bump (16 Pro raised & enlarged; 12/13 Pro keep previous 16 Pro bump) */}
            <div
              id="iphone16_pro_camera_bump"
              className={`absolute ${
                is16Pro
                  ? 'left-[14px] top-[11px] w-[250px] h-[250px] rounded-[54px]'
                  : 'left-[18px] top-[18px] w-[230px] h-[230px] rounded-[50px]'
              }`}
              style={{
                background: palette.plateauBg,
                boxShadow: palette.plateauShadow,
              }}
            >
              {/* Fine frosted glass micro-grain */}
              <svg
                className={`absolute inset-0 w-full h-full opacity-[0.06] pointer-events-none mix-blend-overlay ${
                  is16Pro ? 'rounded-[54px]' : 'rounded-[50px]'
                }`}
                aria-hidden="true"
              >
                <filter id={grainFilterId}>
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.92"
                    numOctaves="3"
                    stitchTiles="stitch"
                  />
                  <feColorMatrix type="saturate" values="0" />
                </filter>
                <rect width="100%" height="100%" filter={`url(#${grainFilterId})`} />
              </svg>

              {/* Top-Left Lens */}
              <div className="absolute left-[13px] top-[13px]">
                <CameraLens
                  size={is16Pro ? 104 : 96}
                  apertureSize={is16Pro ? 28 : 26}
                  ringBg={palette.lensRingBg}
                  ringShadow={palette.lensRingShadow}
                />
              </div>

              {/* Bottom-Left Lens */}
              <div className="absolute left-[13px] bottom-[13px]">
                <CameraLens
                  size={is16Pro ? 104 : 96}
                  apertureSize={is16Pro ? 30 : 28}
                  ringBg={palette.lensRingBg}
                  ringShadow={palette.lensRingShadow}
                />
              </div>

              {/* Middle-Right Lens */}
              <div className="absolute right-[13px] top-1/2 -translate-y-1/2">
                <CameraLens
                  size={is16Pro ? 104 : 96}
                  apertureSize={is16Pro ? 35 : 33}
                  ringBg={palette.lensRingBg}
                  ringShadow={palette.lensRingShadow}
                />
              </div>

              {/* True Tone Flash — centered directly above middle-right lens */}
              <div
                className="absolute right-[43px] top-[15px] w-[36px] h-[36px] rounded-full flex items-center justify-center overflow-hidden transition-all duration-300"
                style={{
                  background: isFlashlightOn
                    ? 'radial-gradient(circle, #ffffff 0%, #fffbeb 55%, #fde68a 100%)'
                    : 'radial-gradient(circle at 48% 46%, rgba(255, 253, 248, 0.96) 0%, rgba(238, 240, 244, 0.9) 42%, rgba(212, 215, 222, 0.84) 76%, rgba(186, 190, 198, 0.88) 100%)',
                  boxShadow: isFlashlightOn
                    ? '0 0 38px 14px rgba(255, 248, 214, 0.92), 0 0 16px 4px rgba(255, 255, 255, 0.95), inset 0 1px 2px #ffffff'
                    : palette.flashOuterRingShadow,
                }}
              >
                <div
                  className="absolute inset-[2px] rounded-full pointer-events-none"
                  style={{
                    background:
                      'repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1.5px, rgba(168,172,180,0.16) 2.5px, rgba(245,245,248,0.18) 4px)',
                    opacity: isFlashlightOn ? 0.25 : 0.72,
                  }}
                />
                <div
                  className="w-[18px] h-[18px] rounded-full relative pointer-events-none"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 50%, rgba(255, 253, 246, 0.94) 0%, rgba(244, 243, 242, 0.6) 54%, rgba(220, 221, 226, 0) 100%)',
                    boxShadow: 'inset 0 0 3px rgba(255,255,255,0.7)',
                  }}
                />
              </div>

              {/* LiDAR Scanner — centered directly below middle-right lens */}
              <div
                className="absolute right-[43px] bottom-[15px] w-[36px] h-[36px] rounded-full"
                style={{
                  background: '#050505',
                }}
              />

              {/* Rear Acoustic Mic Pinhole — beside LiDAR Scanner */}
              <div
                className="absolute right-[21px] bottom-[30px] w-[7.5px] h-[7.5px] rounded-full flex items-center justify-center"
                style={{ background: palette.micBevelBg }}
              >
                <div
                  className="w-[4.5px] h-[4.5px] rounded-full"
                  style={{
                    background: palette.micHoleBg,
                    boxShadow: palette.micHoleShadow,
                  }}
                />
              </div>
            </div>

            {/* Dead-Centered Apple Logo on Seamless Matte Back Glass */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <button
                type="button"
                onClick={onFlipToFront}
                aria-label="Flip back to front screen"
                title="Tap to flip back to front screen"
                className="pointer-events-auto flex items-center justify-center p-6 rounded-full cursor-pointer active:scale-95 transition-transform focus:outline-none"
              >
                <svg viewBox="0 0 384 512" className="w-[84px] h-[100px]" aria-hidden="true">
                  <defs>
                    <linearGradient id={logoGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={palette.appleLogoStops[0]} stopOpacity="0.96" />
                      <stop offset="55%" stopColor={palette.appleLogoStops[1]} stopOpacity="0.96" />
                      <stop offset="100%" stopColor={palette.appleLogoStops[2]} stopOpacity="0.96" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"
                    fill={`url(#${logoGradId})`}
                    stroke={palette.appleLogoStroke}
                    strokeWidth="2.5"
                  />
                </svg>
              </button>
            </div>
          </>
        ) : is16Base ? (
          /* ============================================================
             iPHONE 16 & iPHONE 16 PLUS REAR CHASSIS:
             - Seamless color-infused frosted matte back glass + centered Apple Logo
             - Top-left vertical pill camera plateau (deeper matching tint)
             - 2 vertically stacked Camera Lenses + mic dot on inner right edge
             - True Tone LED Flash flush in back glass to the right of the pill
             ============================================================ */
          <>
            <div
              className="absolute inset-[4px] rounded-[58px] overflow-hidden"
              style={{
                background: palette.glassPanelBg,
                boxShadow: palette.glassPanelShadow,
              }}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: palette.glassGrainBg }}
              />
            </div>

            {/* Subtle top & bottom metallic edge sheen highlights */}
            <div
              className="absolute inset-x-0 top-0 h-10 pointer-events-none"
              style={{ background: palette.topSheenBg }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-10 pointer-events-none"
              style={{ background: palette.bottomSheenBg }}
            />

            {/* 4 Subtle Flush Antenna Bands along outer aluminum rails */}
            <div
              className="absolute left-0 top-[74px] w-[12px] h-[5px] pointer-events-none"
              style={{ background: palette.antennaLeftBg }}
            />
            <div
              className="absolute right-0 top-[74px] w-[12px] h-[5px] pointer-events-none"
              style={{ background: palette.antennaRightBg }}
            />
            <div
              className="absolute left-0 bottom-[82px] w-[12px] h-[5px] pointer-events-none"
              style={{ background: palette.antennaLeftBg }}
            />
            <div
              className="absolute right-0 bottom-[82px] w-[12px] h-[5px] pointer-events-none"
              style={{ background: palette.antennaRightBg }}
            />

            {/* Vertical Pill Dual-Camera Plateau */}
            <div
              id="iphone16_camera_pill"
              className="absolute left-[18px] top-[18px] w-[96px] h-[196px] rounded-full"
              style={{
                background: palette.plateauBg,
                boxShadow: palette.plateauShadow,
              }}
            >
              <svg
                className="absolute inset-0 w-full h-full opacity-[0.06] pointer-events-none mix-blend-overlay rounded-full"
                aria-hidden="true"
              >
                <filter id={grainFilterId}>
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.92"
                    numOctaves="3"
                    stitchTiles="stitch"
                  />
                  <feColorMatrix type="saturate" values="0" />
                </filter>
                <rect width="100%" height="100%" filter={`url(#${grainFilterId})`} />
              </svg>

              {/* Top Vertical Camera Lens */}
              <div className="absolute left-1/2 -translate-x-1/2 top-[8px]">
                <CameraLens
                  size={80}
                  apertureSize={26}
                  ringBg={palette.lensRingBg}
                  ringShadow={palette.lensRingShadow}
                />
              </div>

              {/* Bottom Vertical Camera Lens */}
              <div className="absolute left-1/2 -translate-x-1/2 bottom-[8px]">
                <CameraLens
                  size={80}
                  apertureSize={28}
                  ringBg={palette.lensRingBg}
                  ringShadow={palette.lensRingShadow}
                />
              </div>

              {/* Mic Pinhole centered vertically on right side of pill */}
              <div
                className="absolute right-[5px] top-1/2 -translate-y-1/2 w-[6.5px] h-[6.5px] rounded-full flex items-center justify-center"
                style={{ background: palette.micBevelBg }}
              >
                <div
                  className="w-[4px] h-[4px] rounded-full"
                  style={{
                    background: palette.micHoleBg,
                    boxShadow: palette.micHoleShadow,
                  }}
                />
              </div>
            </div>

            {/* Flush True Tone LED Flash in Back Glass outside right of pill */}
            <div
              className="absolute left-[130px] top-[101px] w-[30px] h-[30px] rounded-full flex items-center justify-center overflow-hidden transition-all duration-300"
              style={{
                background: isFlashlightOn
                  ? 'radial-gradient(circle, #ffffff 0%, #fffbeb 55%, #fde68a 100%)'
                  : 'radial-gradient(circle at 48% 46%, rgba(255, 253, 248, 0.96) 0%, rgba(238, 240, 244, 0.9) 42%, rgba(212, 215, 222, 0.84) 76%, rgba(186, 190, 198, 0.88) 100%)',
                boxShadow: isFlashlightOn
                  ? '0 0 36px 13px rgba(255, 248, 214, 0.92), 0 0 14px 4px rgba(255, 255, 255, 0.95), inset 0 1px 2px #ffffff'
                  : palette.flashOuterRingShadow,
              }}
            >
              <div
                className="absolute inset-[2px] rounded-full pointer-events-none"
                style={{
                  background:
                    'repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1.5px, rgba(168,172,180,0.16) 2.5px, rgba(245,245,248,0.18) 4px)',
                  opacity: isFlashlightOn ? 0.25 : 0.72,
                }}
              />
              <div
                className="w-[15px] h-[15px] rounded-full relative pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, rgba(255, 253, 246, 0.94) 0%, rgba(244, 243, 242, 0.6) 54%, rgba(220, 221, 226, 0) 100%)',
                  boxShadow: 'inset 0 0 3px rgba(255,255,255,0.7)',
                }}
              />
            </div>

            {/* Dead-Centered Apple Logo on Seamless Matte Back Glass */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <button
                type="button"
                onClick={onFlipToFront}
                aria-label="Flip back to front screen"
                title="Tap to flip back to front screen"
                className="pointer-events-auto flex items-center justify-center p-6 rounded-full cursor-pointer active:scale-95 transition-transform focus:outline-none"
              >
                <svg viewBox="0 0 384 512" className="w-[82px] h-[98px]" aria-hidden="true">
                  <defs>
                    <linearGradient id={logoGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={palette.appleLogoStops[0]} stopOpacity="0.96" />
                      <stop offset="55%" stopColor={palette.appleLogoStops[1]} stopOpacity="0.96" />
                      <stop offset="100%" stopColor={palette.appleLogoStops[2]} stopOpacity="0.96" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"
                    fill={`url(#${logoGradId})`}
                    stroke={palette.appleLogoStroke}
                    strokeWidth="2.5"
                  />
                </svg>
              </button>
            </div>
          </>
        ) : isAir ? (
          /* ============================================================
             iPHONE 17 AIR REAR CHASSIS:
             - Continuous frosted matte glass back (no lower Pro cutout)
             - Sleek top horizontal capsule camera plateau
             - Single large camera lens on left + mic & flash on right
             ============================================================ */
          <>
            {/* Continuous Frosted Back Glass inside slim polished outer metallic frame rim */}
            <div
              className="absolute inset-[4px] rounded-[58px] overflow-hidden"
              style={{
                background: palette.glassPanelBg,
                boxShadow: palette.glassPanelShadow,
              }}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: palette.glassGrainBg }}
              />
            </div>

            {/* Subtle top & bottom metallic edge sheen highlights */}
            <div
              className="absolute inset-x-0 top-0 h-10 pointer-events-none"
              style={{ background: palette.topSheenBg }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-10 pointer-events-none"
              style={{ background: palette.bottomSheenBg }}
            />

            {/* 4 Subtle Flush Antenna Bands along outer titanium rails */}
            <div
              className="absolute left-0 top-[74px] w-[12px] h-[5px] pointer-events-none"
              style={{ background: palette.antennaLeftBg }}
            />
            <div
              className="absolute right-0 top-[74px] w-[12px] h-[5px] pointer-events-none"
              style={{ background: palette.antennaRightBg }}
            />
            <div
              className="absolute left-0 bottom-[82px] w-[12px] h-[5px] pointer-events-none"
              style={{ background: palette.antennaLeftBg }}
            />
            <div
              className="absolute right-0 bottom-[82px] w-[12px] h-[5px] pointer-events-none"
              style={{ background: palette.antennaRightBg }}
            />

            {/* Full-Width Horizontal Capsule/Pill Camera Plateau */}
            <div
              id="iphone17_air_camera_bar"
              className="absolute left-[14px] right-[14px] top-[16px] rounded-[56px]"
              style={{
                height: 112,
                background: palette.plateauBg,
                boxShadow: palette.plateauShadow,
              }}
            >
              {/* Subtle milled anodized matte micro-grain */}
              <svg
                className="absolute inset-0 w-full h-full opacity-[0.06] pointer-events-none mix-blend-overlay rounded-[56px]"
                aria-hidden="true"
              >
                <filter id={grainFilterId}>
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.92"
                    numOctaves="3"
                    stitchTiles="stitch"
                  />
                  <feColorMatrix type="saturate" values="0" />
                </filter>
                <rect width="100%" height="100%" filter={`url(#${grainFilterId})`} />
              </svg>

              {/* Single Left 48MP Fusion Camera Lens centered inside capsule end */}
              <div className="absolute left-[11px] top-1/2 -translate-y-1/2">
                <CameraLens
                  size={90}
                  apertureSize={26}
                  ringBg={palette.lensRingBg}
                  ringShadow={palette.lensRingShadow}
                />
              </div>

              {/* Right Horizontal Sensor Pair: Mic Pinhole + Frosted True Tone Flash */}
              <div className="absolute right-[24px] top-1/2 -translate-y-1/2 flex items-center gap-[18px]">
                {/* Micro-Perforated Acoustic Microphone Dot */}
                <div
                  className="w-[9px] h-[9px] rounded-full flex items-center justify-center"
                  style={{ background: palette.micBevelBg }}
                >
                  <div
                    className="w-[5.5px] h-[5.5px] rounded-full"
                    style={{
                      background: palette.micHoleBg,
                      boxShadow: palette.micHoleShadow,
                    }}
                  />
                </div>

                {/* Compact Frosted True Tone LED Flash */}
                <div
                  className="w-[30px] h-[30px] rounded-full relative flex items-center justify-center overflow-hidden transition-all duration-300"
                  style={{
                    background: isFlashlightOn
                      ? 'radial-gradient(circle, #ffffff 0%, #fffbeb 55%, #fde68a 100%)'
                      : 'radial-gradient(circle at 48% 46%, rgba(255, 253, 248, 0.96) 0%, rgba(238, 240, 244, 0.9) 42%, rgba(212, 215, 222, 0.84) 76%, rgba(186, 190, 198, 0.88) 100%)',
                    boxShadow: isFlashlightOn
                      ? '0 0 36px 13px rgba(255, 248, 214, 0.92), 0 0 14px 4px rgba(255, 255, 255, 0.95), inset 0 1px 2px #ffffff'
                      : palette.flashOuterRingShadow,
                  }}
                >
                  <div
                    className="absolute inset-[2px] rounded-full pointer-events-none"
                    style={{
                      background:
                        'repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1.5px, rgba(168,172,180,0.16) 2.5px, rgba(245,245,248,0.18) 4px)',
                      opacity: isFlashlightOn ? 0.25 : 0.72,
                    }}
                  />
                  <div
                    className="w-[15px] h-[15px] rounded-full relative pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 50%, rgba(255, 253, 246, 0.94) 0%, rgba(244, 243, 242, 0.6) 54%, rgba(220, 221, 226, 0) 100%)',
                      boxShadow: 'inset 0 0 3px rgba(255,255,255,0.7)',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Dead-Centered Apple Logo on Seamless Frosted Back Glass */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <button
                type="button"
                onClick={onFlipToFront}
                aria-label="Flip back to front screen"
                title="Tap to flip back to front screen"
                className="pointer-events-auto flex items-center justify-center p-6 rounded-full cursor-pointer active:scale-95 transition-transform focus:outline-none"
              >
                <svg viewBox="0 0 384 512" className="w-[82px] h-[98px]" aria-hidden="true">
                  <defs>
                    <linearGradient id={logoGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={palette.appleLogoStops[0]} stopOpacity="0.96" />
                      <stop offset="55%" stopColor={palette.appleLogoStops[1]} stopOpacity="0.96" />
                      <stop offset="100%" stopColor={palette.appleLogoStops[2]} stopOpacity="0.96" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"
                    fill={`url(#${logoGradId})`}
                    stroke={palette.appleLogoStroke}
                    strokeWidth="2.5"
                  />
                </svg>
              </button>
            </div>
          </>
        ) : (
          /* ============================================================
             iPHONE 17 PRO REAR CHASSIS:
             - Full-width tall triple-camera CNC plateau + LiDAR
             - Lower matte Ceramic Shield inset panel + Apple Logo
             ============================================================ */
          <>
            {/* Top & Bottom subtle cylindrical sheen highlights across aluminum unibody */}
            <div
              className="absolute inset-x-0 top-0 h-14 pointer-events-none"
              style={{
                background: palette.topSheenBg,
              }}
            />
            <div
              className="absolute inset-x-0 bottom-0 h-14 pointer-events-none"
              style={{
                background: palette.bottomSheenBg,
              }}
            />

            {/* 4 Subtle Flush Antenna Bands along the outer curved rails */}
            <div
              className="absolute left-0 top-[74px] w-[15px] h-[5.5px] pointer-events-none"
              style={{
                background: palette.antennaLeftBg,
              }}
            />
            <div
              className="absolute right-0 top-[74px] w-[15px] h-[5.5px] pointer-events-none"
              style={{
                background: palette.antennaRightBg,
              }}
            />
            <div
              className="absolute left-0 bottom-[82px] w-[15px] h-[5.5px] pointer-events-none"
              style={{
                background: palette.antennaLeftBg,
              }}
            />
            <div
              className="absolute right-0 bottom-[82px] w-[15px] h-[5.5px] pointer-events-none"
              style={{
                background: palette.antennaRightBg,
              }}
            />

            {/* FULL-WIDTH RAISED CAMERA PLATEAU (CNC-Milled iPhone 17 Pro / 18 Pro — raised closer to top) */}
            <div
              className={`absolute left-[13px] right-[13px] top-[10px] ${
                isIPhone17Pro ? 'rounded-[58px]' : 'rounded-[54px]'
              }`}
              style={{
                height: isIPhone17Pro ? 234 : 220,
                background: palette.plateauBg,
                boxShadow: palette.plateauShadow,
              }}
            >
              {/* Fine bead-blasted anodized matte aluminum micro-grain */}
              <svg
                className={`absolute inset-0 w-full h-full opacity-[0.065] pointer-events-none mix-blend-overlay ${
                  isIPhone17Pro ? 'rounded-[58px]' : 'rounded-[54px]'
                }`}
                aria-hidden="true"
              >
                <filter id={grainFilterId}>
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.92"
                    numOctaves="3"
                    stitchTiles="stitch"
                  />
                  <feColorMatrix type="saturate" values="0" />
                </filter>
                <rect width="100%" height="100%" filter={`url(#${grainFilterId})`} />
              </svg>

              {/* Left Triple Pro Camera Array */}
              <div className="absolute left-[7px] top-[7px]">
                <CameraLens
                  size={lensSize}
                  apertureSize={isIPhone17Pro ? 28 : 26}
                  ringBg={palette.lensRingBg}
                  ringShadow={palette.lensRingShadow}
                />
              </div>

              <div className="absolute left-[7px] bottom-[7px]">
                <CameraLens
                  size={lensSize}
                  apertureSize={isIPhone17Pro ? 30 : 28}
                  ringBg={palette.lensRingBg}
                  ringShadow={palette.lensRingShadow}
                />
              </div>

              <div
                className="absolute"
                style={{
                  left: isIPhone17Pro ? 108 : 100,
                  top: '50%',
                  transform: 'translateY(-50%)',
                }}
              >
                <CameraLens
                  size={lensSize}
                  apertureSize={isIPhone17Pro ? 35 : 33}
                  ringBg={palette.lensRingBg}
                  ringShadow={palette.lensRingShadow}
                />
              </div>

              {/* Right Vertical Sensor Column: True Tone Flash, Mic Pinhole, LiDAR Scanner */}
              <div className="absolute right-[26px] top-[20px] bottom-[20px] flex flex-col items-center justify-between">
                {/* True Tone Adaptive LED Flash */}
                <div
                  className="w-[38px] h-[38px] rounded-full relative flex items-center justify-center overflow-hidden transition-all duration-300"
                  style={{
                    background: isFlashlightOn
                      ? 'radial-gradient(circle, #ffffff 0%, #fffbeb 55%, #fde68a 100%)'
                      : 'radial-gradient(circle at 48% 46%, rgba(255, 253, 248, 0.94) 0%, rgba(240, 240, 243, 0.88) 38%, rgba(218, 219, 224, 0.82) 72%, rgba(192, 194, 200, 0.86) 100%)',
                    boxShadow: isFlashlightOn
                      ? '0 0 38px 14px rgba(255, 248, 214, 0.92), 0 0 16px 4px rgba(255, 255, 255, 0.95), inset 0 1px 2px #ffffff'
                      : palette.flashOuterRingShadow,
                  }}
                >
                  <div
                    className="absolute inset-[2px] rounded-full pointer-events-none"
                    style={{
                      background:
                        'repeating-radial-gradient(circle at 50% 50%, rgba(255,255,255,0.22) 0px, rgba(255,255,255,0.22) 1.5px, rgba(168,172,180,0.14) 2.5px, rgba(245,245,248,0.18) 4px)',
                      opacity: isFlashlightOn ? 0.25 : 0.72,
                    }}
                  />
                  <div
                    className="w-[20px] h-[20px] rounded-full relative pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle at 50% 50%, rgba(255, 253, 246, 0.92) 0%, rgba(244, 243, 242, 0.58) 54%, rgba(220, 221, 226, 0) 100%)',
                      boxShadow: 'inset 0 0 4px rgba(255,255,255,0.65)',
                    }}
                  />
                </div>

                {/* Rear Acoustic Microphone Pinhole */}
                <div
                  className="w-[7.5px] h-[7.5px] rounded-full flex items-center justify-center"
                  style={{
                    background: palette.micBevelBg,
                  }}
                >
                  <div
                    className="w-[4.5px] h-[4.5px] rounded-full"
                    style={{
                      background: palette.micHoleBg,
                      boxShadow: palette.micHoleShadow,
                    }}
                  />
                </div>

                {/* LiDAR Scanner — Completely Flat, Flush, Pure Pitch-Black Disc */}
                <div
                  className="w-[38px] h-[38px] rounded-full"
                  style={{
                    background: '#050505',
                  }}
                />
              </div>
            </div>

            {/* LOWER MATTE CERAMIC SHIELD GLASS INSET PANEL + APPLE LOGO */}
            <div
              className="absolute left-[18px] right-[18px] bottom-[24px] rounded-[46px] flex items-center justify-center"
              style={{
                top: isIPhone17Pro ? 270 : 256,
                background: palette.glassPanelBg,
                boxShadow: palette.glassPanelShadow,
              }}
            >
              <div
                className="absolute inset-0 rounded-[46px] pointer-events-none"
                style={{
                  background: palette.glassGrainBg,
                }}
              />

              <button
                type="button"
                onClick={onFlipToFront}
                aria-label="Flip back to front screen"
                title="Tap to flip back to front screen"
                className="relative z-10 flex items-center justify-center p-6 rounded-full cursor-pointer active:scale-95 transition-transform focus:outline-none"
              >
                <svg
                  viewBox="0 0 384 512"
                  className="w-[86px] h-[104px]"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id={logoGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={palette.appleLogoStops[0]} stopOpacity="0.95" />
                      <stop offset="55%" stopColor={palette.appleLogoStops[1]} stopOpacity="0.95" />
                      <stop offset="100%" stopColor={palette.appleLogoStops[2]} stopOpacity="0.95" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z"
                    fill={`url(#${logoGradId})`}
                    stroke={palette.appleLogoStroke}
                    strokeWidth="3"
                  />
                </svg>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
