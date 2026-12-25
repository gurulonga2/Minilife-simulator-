import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Video, Calendar, Sun, Camera, Mail, FileText, CheckSquare, Clock, Tv2, Rocket, Play, Compass, Heart, Wallet, Settings, Phone, MessageSquare, Music, Star, X, ShieldCheck, Award, Car, Warehouse, FolderOpen, User, Utensils, Refrigerator
} from 'lucide-react';
import { AppConfig, AppStoreItem, CalendarEvent } from '../types';
import { WidgetClock } from './WidgetClock';
import { WidgetCalendar } from './WidgetCalendar';
import { isDarkWallpaper } from '../lib/wallpaper';
import { getSimulatedTime, SIMULATED_TIME_OFFSET_EVENT } from '../lib/time';
import { useHardwareState } from '../lib/hardware';
import { DEVICE_SMS_UPDATED_EVENT, getUnreadSmsCount } from '../lib/smsInbox';
import {
  WA_ICONS_UPDATED_EVENT,
  checkWaPlusLifecycle,
  getSelectedWaIconId,
  getWaCustomIcon,
  isWaPlusActiveLocally,
} from '../lib/whatsappPlus';
import { WA_EVENT, getActiveWaPhone } from '../lib/whatsappCloud';
import { checkHavenstoneHotelLifecycle } from '../lib/havenstone';

interface HomeScreenProps {
  onAppClick: (id: string) => void;
  installedExtraApps: AppStoreItem[];
  homePages: (string | null)[][];
  setHomePages: React.Dispatch<React.SetStateAction<(string | null)[][]>>;
  dockApps: AppConfig[];
  wallpaper?: string;
  events?: CalendarEvent[];
}

const ALL_APPS_DATA: Record<string, { name: string; iconType: string; iconColor?: string }> = {
  facetime: { name: 'FaceTime', iconType: 'facetime' },
  calendar: { name: 'Calendar', iconType: 'calendar' },
  photos: { name: 'Photos', iconType: 'photos' },
  camera: { name: 'Camera', iconType: 'camera' },
  mail: { name: 'Mail', iconType: 'mail' },
  notes: { name: 'Notes', iconType: 'notes' },
  reminders: { name: 'Reminders', iconType: 'reminders' },
  clock: { name: 'Clock', iconType: 'clock' },
  appletv: { name: 'tv', iconType: 'appletv' },
  podcasts: { name: 'Podcasts', iconType: 'podcasts' },
  appstore: { name: 'App Store', iconType: 'appstore' },
  maps: { name: 'Maps', iconType: 'maps' },
  wallet: { name: 'Wallet', iconType: 'wallet' },
  settings: { name: 'Settings', iconType: 'settings' },
  monipay: { name: 'MoniPay', iconType: 'monipay' },
  polynational: { name: 'Polynational', iconType: 'polynational' },
  vpn: { name: 'VPN', iconType: 'vpn' },
  ferizon: { name: 'Ferizon', iconType: 'ferizon' },
  shopwithscrip: { name: 'ShopWithScrip', iconType: 'shopwithscrip' },
  cardcosmic: { name: 'Card Cosmic', iconType: 'cardcosmic' },
  calculator: { name: 'Calculator', iconType: 'calculator' },
  shopit: { name: 'Shopit', iconType: 'shopit' },
  storage: { name: 'Storage', iconType: 'storage' },
  lifestyle: { name: 'Lifestyle', iconType: 'lifestyle' },
  btcgo: { name: 'BTCgo', iconType: 'btcgo' },
  gobet: { name: 'Gobet', iconType: 'gobet' },
  whatsapp: { name: 'WhatsApp', iconType: 'whatsapp' },
  polanco: { name: 'Polanco Motors', iconType: 'polanco' },
  garage: { name: 'The Garage', iconType: 'garage' },
  netflix: { name: 'Netflix', iconType: 'netflix' },
  x: { name: 'X', iconType: 'x' },
  facebook: { name: 'Facebook', iconType: 'facebook' },
  metabusiness: { name: 'Meta Business', iconType: 'metabusiness' },
  files: { name: 'Files', iconType: 'files' },
  profile: { name: 'Profile', iconType: 'profile' },
  foodora: { name: 'Foodora Health', iconType: 'foodora' },
  refrigerator: { name: 'Refrigerator', iconType: 'refrigerator' },
  kash: { name: 'KASH', iconType: 'kash' },
  havenstone: { name: 'Havenstone', iconType: 'havenstone' },
};

export const HomeScreen: React.FC<HomeScreenProps> = React.memo(({
  onAppClick,
  installedExtraApps,
  homePages,
  setHomePages,
  dockApps,
  wallpaper = '',
  events = []
}) => {
  const darkLabels = isDarkWallpaper(wallpaper);
  const { isAndroid, isSamsungZFold8, isGenericAndroid } = useHardwareState();
  const [currentPage, setCurrentPageState] = useState(0);
  const directionRef = useRef(0);
  const [calendarIconDate, setCalendarIconDate] = useState(() => {
    const d = new Date(getSimulatedTime());
    return {
      shortWeekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNumber: d.getDate(),
    };
  });
  const [unreadSmsCount, setUnreadSmsCount] = useState<number>(() => getUnreadSmsCount());
  const [waIconId, setWaIconId] = useState<string>(() => {
    const phone = getActiveWaPhone();
    return isWaPlusActiveLocally(phone) ? getSelectedWaIconId() : 'classic';
  });

  useEffect(() => {
    const syncSms = () => setUnreadSmsCount(getUnreadSmsCount());
    syncSms();
    window.addEventListener(DEVICE_SMS_UPDATED_EVENT, syncSms);
    window.addEventListener('storage', syncSms);
    return () => {
      window.removeEventListener(DEVICE_SMS_UPDATED_EVENT, syncSms);
      window.removeEventListener('storage', syncSms);
    };
  }, []);

  useEffect(() => {
    const syncWaIcon = () => {
      const phone = getActiveWaPhone();
      setWaIconId(isWaPlusActiveLocally(phone) ? getSelectedWaIconId() : 'classic');
    };
    const runLifecycle = () => {
      const phone = getActiveWaPhone();
      if (phone) {
        void checkWaPlusLifecycle(phone).then(syncWaIcon);
      } else {
        syncWaIcon();
      }
      void checkHavenstoneHotelLifecycle();
    };
    runLifecycle();
    const timer = window.setInterval(runLifecycle, 30000);
    window.addEventListener(WA_ICONS_UPDATED_EVENT, syncWaIcon);
    window.addEventListener(WA_EVENT, syncWaIcon);
    window.addEventListener('storage', syncWaIcon);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, runLifecycle);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener(WA_ICONS_UPDATED_EVENT, syncWaIcon);
      window.removeEventListener(WA_EVENT, syncWaIcon);
      window.removeEventListener('storage', syncWaIcon);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, runLifecycle);
    };
  }, []);

  useEffect(() => {
    const sync = () => {
      const d = new Date(getSimulatedTime());
      const shortWeekday = d.toLocaleDateString('en-US', { weekday: 'short' });
      const dayNumber = d.getDate();
      setCalendarIconDate((prev) =>
        prev.shortWeekday === shortWeekday && prev.dayNumber === dayNumber
          ? prev
          : { shortWeekday, dayNumber }
      );
    };
    sync();
    const timer = setInterval(sync, 5000);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, sync);
    return () => {
      clearInterval(timer);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, sync);
    };
  }, []);

  const setCurrentPage = (newPage: number | ((prev: number) => number)) => {
    setCurrentPageState(prev => {
      const resolvedPage = typeof newPage === 'function' ? newPage(prev) : newPage;
      directionRef.current = resolvedPage > prev ? 1 : resolvedPage < prev ? -1 : 0;
      return resolvedPage;
    });
  };

  const [isJiggleMode, setIsJiggleMode] = useState(false);

  // Swipe gesture detection
  const swipeStartX = useRef<number | null>(null);
  const swipeStartY = useRef<number | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (isJiggleMode) return;
    const touch = e.touches[0];
    swipeStartX.current = touch.clientX;
    swipeStartY.current = touch.clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (isJiggleMode) return;
    if (swipeStartX.current === null || swipeStartY.current === null) return;
    
    const touch = e.changedTouches[0];
    const diffX = touch.clientX - swipeStartX.current;
    const diffY = touch.clientY - swipeStartY.current;
    
    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 40) {
      if (diffX > 0) {
        setCurrentPage(prev => Math.max(prev - 1, 0));
      } else {
        setCurrentPage(prev => Math.min(prev + 1, homePages.length - 1));
      }
    }
    swipeStartX.current = null;
    swipeStartY.current = null;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isJiggleMode) return;
    const target = e.target as HTMLElement;
    if (target.closest('[draggable]') || target.closest('button')) return;
    
    swipeStartX.current = e.clientX;
    swipeStartY.current = e.clientY;
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (isJiggleMode) return;
    if (swipeStartX.current === null || swipeStartY.current === null) return;
    
    const diffX = e.clientX - swipeStartX.current;
    const diffY = e.clientY - swipeStartY.current;
    
    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 40) {
      if (diffX > 0) {
        setCurrentPage(prev => Math.max(prev - 1, 0));
      } else {
        setCurrentPage(prev => Math.min(prev + 1, homePages.length - 1));
      }
    }
    swipeStartX.current = null;
    swipeStartY.current = null;
  };

  // Drag states
  const [draggedAppId, setDraggedAppId] = useState<string | null>(null);

  // Helper to resolve metadata
  const getAppMetadata = (id: string) => {
    if (id === 'appstore' && isAndroid) {
      return { name: 'Play Store', iconType: 'playstore' };
    }
    if (ALL_APPS_DATA[id]) {
      return ALL_APPS_DATA[id];
    }
    const extra = installedExtraApps.find(a => a.id === id);
    if (extra) {
      return { 
        name: extra.name, 
        iconType: 'generic', 
        iconColor: extra.iconColor 
      };
    }
    return { 
      name: id, 
      iconType: 'generic', 
      iconColor: 'bg-zinc-300' 
    };
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, id: string, pageIdx: number, slotIdx: number) => {
    setDraggedAppId(id);
    e.dataTransfer.setData("text/plain", id);
    e.dataTransfer.setData("sourcePageIdx", String(pageIdx));
    e.dataTransfer.setData("sourceSlotIdx", String(slotIdx));
    // iOS long-press drag visual
    e.currentTarget.classList.add('opacity-40');
  };

  const handleDragEnd = (e: React.DragEvent) => {
    setDraggedAppId(null);
    e.currentTarget.classList.remove('opacity-40');
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDropToIcon = (e: React.DragEvent, targetId: string | null, targetPageIdx: number, targetSlotIdx: number) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData("text/plain") || draggedAppId;
    const sourcePageStr = e.dataTransfer.getData("sourcePageIdx");
    const sourceSlotStr = e.dataTransfer.getData("sourceSlotIdx");
    
    if (!sourceId) return;

    let sourcePageIdx = sourcePageStr !== "" ? parseInt(sourcePageStr) : -1;
    let sourceSlotIdx = sourceSlotStr !== "" ? parseInt(sourceSlotStr) : -1;

    if (sourcePageIdx === -1 || sourceSlotIdx === -1) {
      sourcePageIdx = homePages.findIndex(p => p.includes(sourceId));
      if (sourcePageIdx !== -1) {
        sourceSlotIdx = homePages[sourcePageIdx].indexOf(sourceId);
      }
    }

    if (sourcePageIdx === -1 || sourceSlotIdx === -1) return;
    if (sourcePageIdx === targetPageIdx && sourceSlotIdx === targetSlotIdx) return;

    const newPages = homePages.map(page => [...page]);
    
    // Swap value at target and source
    const targetVal = newPages[targetPageIdx][targetSlotIdx];
    newPages[targetPageIdx][targetSlotIdx] = sourceId;
    newPages[sourcePageIdx][sourceSlotIdx] = targetVal;

    setHomePages(newPages);
  };

  // Helper to render high fidelity iOS icons
  const renderAppIconGraphics = (id: string, iconType: string, overrideColor?: string) => {
    switch (iconType) {
      case 'btcgo':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-zinc-900 via-zinc-950 to-black border border-amber-500/35 flex items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-600 via-amber-400 to-yellow-300 border-2 border-yellow-200/70 shadow-inner flex items-center justify-center">
              <div className="w-7 h-7 rounded-full border border-amber-800/35 flex items-center justify-center">
                <span className="text-zinc-950 font-black text-base leading-none drop-shadow-xs">₿</span>
              </div>
            </div>
          </div>
        );
      case 'gobet':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#18070b] via-[#120408] to-black border border-red-600/45 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <svg viewBox="0 0 40 24" className="w-9 h-5.5 -rotate-12" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M3 13 L23 8 L31 6 L33 9 L26 12 L36 14 L36 17 L13 17 L6 20 L3 17 Z" fill="#e50539" />
              <path d="M13 4 L25 4 L23 8 L13 8 Z" fill="#ff335c" />
              <line x1="37" y1="9" x2="37" y2="21" stroke="#ffffff" strokeWidth="1.6" />
            </svg>
            <span className="text-[8px] font-black italic tracking-tight text-red-500 leading-none mt-0.5">
              Gobet
            </span>
          </div>
        );
      case 'lifestyle':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-amber-500 via-rose-500 to-indigo-600 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="absolute -top-3 -right-3 w-8 h-8 bg-white/20 rounded-full blur-xs"></div>
            <span className="text-white text-xl font-black select-none drop-shadow-xs">🏙️</span>
          </div>
        );
      case 'shopit':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-indigo-500 to-blue-650 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="absolute -top-4 -left-4 w-10 h-10 bg-white/10 rounded-full blur-sm"></div>
            <span className="text-white text-xl font-bold select-none">🛒</span>
          </div>
        );
      case 'storage':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-600 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="absolute -bottom-4 -right-4 w-10 h-10 bg-white/10 rounded-full blur-sm"></div>
            <span className="text-white text-xl font-bold select-none">📦</span>
          </div>
        );
      case 'files':
        return (
          <div className="w-13 h-13 rounded-2xl bg-white border border-zinc-100 flex items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="w-9 h-8 rounded-lg bg-gradient-to-b from-sky-400 to-blue-600 flex items-center justify-center shadow-xs relative">
              <div className="absolute -top-1.5 left-0 w-4 h-2 rounded-t-md bg-sky-400" />
              <FolderOpen className="w-4.5 h-4.5 text-white/95" />
            </div>
          </div>
        );
      case 'facetime':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-emerald-400 to-emerald-650 flex items-center justify-center shadow-md select-none pointer-events-none">
            <Video className="w-7 h-7 text-white fill-white/10" />
          </div>
        );
      case 'calendar':
        return (
          <div className="w-13 h-13 rounded-2xl bg-white border border-zinc-100 flex flex-col items-center justify-start overflow-hidden shadow-md select-none pointer-events-none">
            <div className="bg-red-500 text-white text-[8px] font-black w-full text-center py-0.5 uppercase tracking-wider">{calendarIconDate.shortWeekday}</div>
            <span className="text-xl font-extrabold text-zinc-900 mt-0.5 tabular-nums">{calendarIconDate.dayNumber}</span>
          </div>
        );
      case 'photos':
        return (
          <div className="w-13 h-13 rounded-2xl bg-white border border-zinc-50 flex items-center justify-center shadow-md overflow-hidden select-none pointer-events-none relative">
            <div className="w-7 h-7 relative flex items-center justify-center animate-spin-slow">
              <span className="absolute w-3 h-3 bg-red-400 rounded-full scale-100 -translate-x-1.5 -translate-y-1.5 opacity-80"></span>
              <span className="absolute w-3 h-3 bg-yellow-400 rounded-full scale-100 translate-x-1.5 -translate-y-1.5 opacity-80"></span>
              <span className="absolute w-3 h-3 bg-blue-400 rounded-full scale-100 translate-x-1.5 translate-y-1.5 opacity-80"></span>
              <span className="absolute w-3 h-3 bg-emerald-400 rounded-full scale-100 -translate-x-1.5 translate-y-1.5 opacity-80"></span>
              <span className="absolute w-2 h-2 bg-purple-400 rounded-full scale-100"></span>
            </div>
          </div>
        );
      case 'camera':
        return (
          <div className="w-13 h-13 rounded-2xl bg-zinc-800 flex items-center justify-center shadow-md border border-zinc-700 select-none pointer-events-none relative">
            <div className="w-10 h-10 rounded-full bg-zinc-900 border border-zinc-600 flex items-center justify-center">
              <div className="w-6 h-6 rounded-full bg-zinc-950 border-2 border-zinc-700 flex items-center justify-center">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-900"></span>
              </div>
            </div>
            <span className="absolute top-2.5 right-2.5 w-1 h-1 bg-amber-400 rounded-full animate-pulse"></span>
          </div>
        );
      case 'mail':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-b from-sky-450 to-sky-600 flex items-center justify-center shadow-md select-none pointer-events-none">
            <Mail className="w-7 h-7 text-white fill-white/10" />
          </div>
        );
      case 'notes':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-b from-amber-50 to-yellow-100 border border-amber-250 flex flex-col justify-between p-1.5 overflow-hidden shadow-md select-none pointer-events-none">
            <div className="h-1 bg-amber-500 rounded-full w-2/3"></div>
            <div className="space-y-1 my-1">
              <div className="h-0.5 bg-yellow-600/20 rounded-full w-full"></div>
              <div className="h-0.5 bg-yellow-600/20 rounded-full w-5/6"></div>
              <div className="h-0.5 bg-yellow-600/20 rounded-full w-4/5"></div>
            </div>
            <div className="h-0.5 bg-yellow-600/20 rounded-full w-1/2"></div>
          </div>
        );
      case 'reminders':
        return (
          <div className="w-13 h-13 rounded-2xl bg-white border border-zinc-100 flex flex-col justify-between p-2 shadow-md select-none pointer-events-none">
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
              <div className="h-0.5 bg-zinc-300 rounded-full w-3/4"></div>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
              <div className="h-0.5 bg-zinc-300 rounded-full w-5/6"></div>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-yellow-500"></span>
              <div className="h-0.5 bg-zinc-300 rounded-full w-2/3"></div>
            </div>
          </div>
        );
      case 'clock':
        return (
          <div className="w-13 h-13 rounded-2xl bg-zinc-950 border border-zinc-800 flex items-center justify-center shadow-md select-none pointer-events-none relative">
            <Clock className="w-7 h-7 text-white" />
            <span className="absolute w-2 h-0.5 bg-red-400 rotate-45 top-1/2 left-1/2 origin-left -translate-x-0.5"></span>
          </div>
        );
      case 'appletv':
        return (
          <div className="w-13 h-13 rounded-2xl bg-zinc-950 border border-zinc-850 flex items-center justify-center font-black tracking-tight text-white shadow-md select-none pointer-events-none text-[10px]">
             tv
          </div>
        );
      case 'podcasts':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-orange-400 to-orange-650 flex items-center justify-center shadow-md select-none pointer-events-none">
            <Rocket className="w-7 h-7 text-white fill-orange-300/25" />
          </div>
        );
      case 'playstore':
        return (
          <div className="w-13 h-13 rounded-2xl bg-white border border-zinc-200 flex items-center justify-center shadow-md select-none pointer-events-none">
            <svg viewBox="0 0 24 24" className="w-7 h-7" xmlns="http://www.w3.org/2000/svg">
              <path d="M3.6 2.3C3.3 2.6 3.1 3.1 3.1 3.8v16.4c0 .7.2 1.2.5 1.5l.1.1 9.2-9.2v-.2L3.7 2.2l-.1.1z" fill="#00D2FF" />
              <path d="M16 15.6l-3.1-3.1v-.2L16 9.2l.1.1 3.7 2.1c1 .6 1 1.6 0 2.2l-3.7 2h-.1z" fill="#FFCE00" />
              <path d="M16.1 15.5L12.9 12.4 3.6 21.7c.3.4.9.4 1.6 0l10.9-6.2z" fill="#F04A4B" />
              <path d="M16.1 9.3L5.2 3.1c-.7-.4-1.3-.3-1.6 0l9.3 9.3 3.2-3.1z" fill="#00E676" />
            </svg>
          </div>
        );
      case 'appstore':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-b from-blue-400 to-blue-600 flex flex-col items-center justify-center shadow-md select-none pointer-events-none">
            <div className="relative w-7 h-7 flex items-center justify-center">
              <span className="absolute w-5 h-1 bg-white rounded-full rotate-60"></span>
              <span className="absolute w-5 h-1 bg-white rounded-full -rotate-60"></span>
              <span className="absolute w-4.5 h-1 bg-white/90 rounded-full -translate-y-0.5"></span>
            </div>
          </div>
        );
      case 'maps':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-b from-sky-300 via-emerald-100 to-emerald-300 border border-emerald-300 overflow-hidden relative shadow-md select-none pointer-events-none">
            <div className="absolute h-1.5 w-full bg-amber-100 top-1/2 rotate-12"></div>
            <div className="absolute w-1.5 h-full bg-amber-100 left-1/2 -rotate-12"></div>
            <div className="absolute top-3 left-4 w-5 h-5 rounded-full border-2 border-dashed border-sky-500 animate-pulse"></div>
            <span className="absolute top-4 left-5 text-sky-600 text-[8px] font-bold font-sans"></span>
          </div>
        );
      case 'wallet':
        return (
          <div className="w-13 h-13 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col justify-end p-1.5 shadow-md select-none pointer-events-none relative">
            <div className="absolute top-2 inset-x-2 h-4 rounded bg-gradient-to-r from-teal-400 to-blue-500 opacity-60"></div>
            <div className="absolute top-4 inset-x-2.5 h-4 rounded bg-gradient-to-r from-amber-400 to-rose-500 opacity-70"></div>
            <div className="h-4 w-full rounded bg-zinc-950 border border-zinc-800 flex items-center p-1">
              <span className="w-1 h-1 rounded-full bg-white/40"></span>
            </div>
          </div>
        );
      case 'settings':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-b from-zinc-350 to-zinc-550 flex items-center justify-center shadow-md select-none pointer-events-none">
            <Settings className="w-7 h-7 text-zinc-900 fill-zinc-100/10 animate-spin-slow" />
          </div>
        );
      case 'phone':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-emerald-400 to-emerald-600 flex items-center justify-center shadow-md select-none pointer-events-none">
            <Phone className="w-7 h-7 text-white fill-white/10" />
          </div>
        );
      case 'safari':
        return (
          <div className="w-13 h-13 rounded-2xl bg-white border border-zinc-100 flex items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="w-9 h-9 rounded-full border border-sky-200 bg-sky-50 flex items-center justify-center rotate-45 text-none">
              <Compass className="w-6 h-6 text-sky-600 font-black" />
            </div>
          </div>
        );
      case 'messages':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-emerald-400 to-emerald-650 flex items-center justify-center shadow-md select-none pointer-events-none">
            <MessageSquare className="w-7 h-7 text-white fill-white" />
          </div>
        );
      case 'music':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-rose-450 to-pink-600 flex items-center justify-center shadow-md select-none pointer-events-none">
            <Music className="w-7 h-7 text-white" />
          </div>
        );
      case 'monipay':
        return (
          <div className="w-13 h-13 rounded-2xl bg-zinc-950 border border-zinc-800 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="absolute -top-6 -right-6 w-12 h-12 bg-emerald-500/10 rounded-full blur-md"></div>
            <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center shadow-sm">
              <span className="text-white font-black text-sm select-none">₦</span>
            </div>
            <span className="text-[7.5px] font-bold text-emerald-400 mt-1 uppercase tracking-widest leading-none font-mono">PAY</span>
          </div>
        );
      case 'polynational':
        return (
          <div className="w-13 h-13 rounded-2xl bg-[#0A1128] border border-amber-500/20 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="absolute -top-6 -right-6 w-12 h-12 bg-amber-500/10 rounded-full blur-md"></div>
            <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center shadow-sm">
              <span className="text-slate-900 font-extrabold text-xs select-none">🌐</span>
            </div>
            <span className="text-[6.5px] font-black text-amber-500 mt-1 uppercase tracking-widest leading-none font-mono">POLY</span>
          </div>
        );
      case 'vpn':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-indigo-900 via-purple-900 to-slate-900 border border-indigo-500/30 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <ShieldCheck className="w-7 h-7 text-indigo-400" />
            <span className="text-[7.5px] font-black text-indigo-300 uppercase tracking-widest leading-none mt-0.5 font-mono">VPN</span>
          </div>
        );
      case 'ferizon':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-red-800 to-red-600 border border-red-500/30 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <span className="text-white font-black text-lg font-serif">F</span>
            <span className="text-[6.5px] font-black text-red-200 uppercase tracking-widest leading-none font-mono">BANK</span>
          </div>
        );
      case 'shopwithscrip':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-emerald-800 to-teal-600 border border-emerald-400/30 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <span className="text-white font-black text-lg">🎁</span>
            <span className="text-[6px] font-black text-emerald-200 uppercase tracking-tight leading-none font-mono">SCRIP</span>
          </div>
        );
      case 'cardcosmic':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-purple-950 via-indigo-950 to-slate-900 border border-purple-500/30 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <span className="text-amber-400 font-black text-base">💳</span>
            <span className="text-[6px] font-black text-purple-300 uppercase tracking-widest leading-none font-mono">COSMIC</span>
          </div>
        );
      case 'calculator':
        if (isSamsungZFold8) {
          return (
            <div className="w-13 h-13 rounded-[16px] bg-gradient-to-br from-[#37d67a] via-[#22b95c] to-[#118a3f] border border-emerald-200/35 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 to-transparent" />
              <div className="grid grid-cols-2 gap-1.5 w-7 h-7 relative z-10">
                <div className="flex items-center justify-center text-white text-[11px] font-black leading-none">+</div>
                <div className="flex items-center justify-center text-white text-[12px] font-black leading-none">−</div>
                <div className="flex items-center justify-center text-white text-[11px] font-black leading-none">×</div>
                <div className="rounded-full bg-white text-[#159947] text-[10px] font-black flex items-center justify-center leading-none shadow-xs">=</div>
              </div>
            </div>
          );
        }
        if (isGenericAndroid) {
          return (
            <div className="w-13 h-13 rounded-full bg-white border border-slate-200/80 flex items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
              <div className="grid grid-cols-2 w-full h-full">
                <div className="bg-[#5f6368] flex items-center justify-center text-white text-[11px] font-bold leading-none pl-1 pt-1">+</div>
                <div className="bg-[#3c4043] flex items-center justify-center text-white text-[12px] font-bold leading-none pr-1 pt-1">−</div>
                <div className="bg-[#3c4043] flex items-center justify-center text-white text-[11px] font-bold leading-none pl-1 pb-1">×</div>
                <div className="bg-[#1a73e8] flex items-center justify-center text-white text-[12px] font-black leading-none pr-1 pb-1">=</div>
              </div>
            </div>
          );
        }
        return (
          <div className="w-13 h-13 rounded-2xl bg-zinc-950 border border-zinc-900 flex flex-col items-center justify-center shadow-md select-none pointer-events-none">
            <div className="grid grid-cols-2 gap-1 w-7 h-7">
              <div className="bg-orange-500 rounded text-white text-[8.1px] font-bold flex items-center justify-center leading-none">+</div>
              <div className="bg-zinc-700 rounded text-white text-[8.1px] font-bold flex items-center justify-center leading-none">-</div>
              <div className="bg-zinc-700 rounded text-white text-[8.1px] font-bold flex items-center justify-center leading-none">×</div>
              <div className="bg-zinc-700 rounded text-white text-[8.1px] font-bold flex items-center justify-center leading-none">=</div>
            </div>
          </div>
        );
      case 'whatsapp': {
        const waSpec = getWaCustomIcon(waIconId);
        return (
          <div
            className="w-13 h-13 rounded-2xl flex items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden"
            style={{
              background: waSpec.bg,
              border: waSpec.border || undefined,
              boxShadow: waSpec.ringColor ? `inset 0 0 0 2px ${waSpec.ringColor}` : undefined,
            }}
          >
            {waSpec.glow && (
              <div className="absolute inset-0 pointer-events-none" style={{ background: waSpec.glow }} />
            )}
            <svg viewBox="0 0 36 36" className="w-8 h-8 relative z-10" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M18 4C10.268 4 4 10.02 4 17.445C4 20.14 4.828 22.65 6.245 24.75L4.55 31L11.02 29.34C13.09 30.52 15.48 31.19 18 31.19C25.732 31.19 32 25.17 32 17.745C32 10.32 25.732 4 18 4Z"
                stroke={waSpec.glyphColor}
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path
                d="M14.1 12.6C13.7 12.6 13.1 12.8 12.7 13.3C12.3 13.8 11.4 14.6 11.4 16.4C11.4 18.2 12.7 19.9 12.9 20.2C13.1 20.5 15.4 24.1 19.1 25.6C21.8 26.7 22.6 26.5 23.3 26.3C24 26.1 25.1 25.4 25.4 24.5C25.7 23.7 25.7 23 25.6 22.8C25.5 22.6 25.1 22.4 24.5 22.1C23.9 21.8 22.1 20.9 21.7 20.8C21.4 20.6 21.1 20.6 20.8 21C20.5 21.4 19.9 22.1 19.7 22.3C19.5 22.5 19.2 22.6 18.8 22.4C18.4 22.2 17.1 21.7 15.6 20.4C14.5 19.4 13.8 18.2 13.6 17.8C13.4 17.4 13.6 17.2 13.8 17C14 16.8 14.3 16.4 14.5 16.1C14.7 15.8 14.8 15.6 14.9 15.3C15 15 14.9 14.7 14.8 14.5C14.7 14.3 14.4 12.6 14.1 12.6Z"
                fill={waSpec.glyphColor}
              />
            </svg>
            {waSpec.accentDot && (
              <span
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full z-10"
                style={{ backgroundColor: waSpec.accentDot }}
              />
            )}
          </div>
        );
      }
      case 'polanco':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-zinc-900 via-zinc-950 to-amber-950 border border-amber-500/45 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="absolute -top-5 -right-5 w-10 h-10 bg-amber-400/15 rounded-full blur-sm" />
            <Car className="w-6.5 h-6.5 text-amber-400" />
            <span className="text-[6px] font-black text-amber-300 uppercase tracking-widest leading-none mt-0.5 font-mono">
              POLANCO
            </span>
          </div>
        );
      case 'garage':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-sky-600 via-indigo-700 to-slate-900 border border-sky-300/35 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="absolute -bottom-5 -left-5 w-10 h-10 bg-sky-300/15 rounded-full blur-sm" />
            <Warehouse className="w-6.5 h-6.5 text-white" />
            <span className="text-[6px] font-black text-sky-200 uppercase tracking-widest leading-none mt-0.5 font-mono">
              GARAGE
            </span>
          </div>
        );
      case 'netflix':
        return (
          <div className="w-13 h-13 rounded-2xl bg-black border border-red-600/40 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-red-600/20 via-transparent to-red-900/30" />
            <svg viewBox="0 0 36 36" className="w-8 h-8 relative z-10" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M9 5H14.5V31H9V5Z" fill="#B20710" />
              <path d="M21.5 5H27V31H21.5V5Z" fill="#B20710" />
              <path d="M9 5H14.6L27 31H21.4L9 5Z" fill="#E50914" />
            </svg>
          </div>
        );
      case 'x':
        return (
          <div className="w-13 h-13 rounded-2xl bg-black border border-zinc-700/70 flex items-center justify-center shadow-md select-none pointer-events-none">
            <svg viewBox="0 0 24 24" className="w-7 h-7 text-white" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </div>
        );
      case 'facebook':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-b from-[#1B74E4] to-[#166FE5] flex items-end justify-center shadow-md select-none pointer-events-none overflow-hidden">
            <svg viewBox="0 0 36 36" className="w-10 h-10 text-white translate-y-0.5" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M21.2 35V21.2h4.6l.7-5.3h-5.3v-3.4c0-1.5.4-2.6 2.6-2.6h2.8V5.2c-.5-.1-2.2-.2-4.1-.2-4.1 0-6.9 2.5-6.9 7v3.9h-4.6v5.3h4.6V35h5.6z" />
            </svg>
          </div>
        );
      case 'metabusiness':
        return (
          <div className="w-13 h-13 rounded-2xl bg-white border border-slate-200/90 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50/70 via-white to-sky-50/80" />
            <svg viewBox="0 0 40 28" className="w-9 h-6.5 relative z-10" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="metaHomeIconGrad" x1="2" y1="14" x2="38" y2="14" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#0082FB" />
                  <stop offset="55%" stopColor="#0064E0" />
                  <stop offset="100%" stopColor="#00A3FF" />
                </linearGradient>
              </defs>
              <path
                d="M11.6 4.5C7.1 4.5 3.5 9.1 3.5 14.7C3.5 19.7 6.5 23.5 10.6 23.5C14.1 23.5 16.7 20.6 19.9 15.2C23.1 9.8 25.5 7.4 28.4 7.4C31.2 7.4 33.4 10.1 33.4 14.3C33.4 18.2 31.3 20.8 28.6 20.8C26.2 20.8 24.4 18.8 22.3 15.2L20.1 18.7C22.6 22.1 25.3 23.8 28.9 23.8C33.5 23.8 36.8 19.7 36.8 14.3C36.8 8.6 33.1 4.5 28.5 4.5C24.8 4.5 22.1 7.3 19.1 12.2C16.3 7.5 14.4 4.5 11.6 4.5ZM10.8 20.5C8.3 20.5 6.6 18.1 6.6 14.6C6.6 10.6 8.8 7.5 11.5 7.5C13.6 7.5 15.3 9.7 17.5 13.7C14.8 18.3 13 20.5 10.8 20.5Z"
                fill="url(#metaHomeIconGrad)"
              />
            </svg>
            <span className="text-[6px] font-black text-[#0064E0] uppercase tracking-wider leading-none mt-0.5 relative z-10">
              SUITE
            </span>
          </div>
        );
      case 'profile':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center shadow-md select-none pointer-events-none">
            <User className="w-7 h-7 text-white" strokeWidth={2.2} />
          </div>
        );
      case 'foodora':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#e51a72] to-[#b00b52] flex items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <Utensils className="w-6.5 h-6.5 text-white" strokeWidth={2.2} />
            <span className="absolute bottom-1 text-[6px] font-black tracking-wider text-white/95 uppercase">
              HEALTH
            </span>
          </div>
        );
      case 'refrigerator':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-sky-400 via-cyan-600 to-blue-700 flex items-center justify-center shadow-md select-none pointer-events-none">
            <Refrigerator className="w-7 h-7 text-white" strokeWidth={2.1} />
          </div>
        );
      case 'kash':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#18181B] via-[#09090B] to-[#000000] border border-white/15 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <div className="absolute -top-5 -right-5 w-11 h-11 rounded-full bg-amber-300/20 blur-md" />
            <span className="text-white font-black text-[22px] tracking-tighter leading-none">K</span>
            <span className="text-[6px] font-black tracking-[0.22em] text-amber-200 uppercase mt-0.5 leading-none">
              KASH
            </span>
          </div>
        );
      case 'havenstone':
        return (
          <div className="w-13 h-13 rounded-2xl bg-gradient-to-br from-[#164437] via-[#113229] to-[#0a1f19] border border-[#d5c392]/40 flex flex-col items-center justify-center shadow-md select-none pointer-events-none relative overflow-hidden">
            <span className="text-white font-black text-[20px] tracking-tight leading-none">H</span>
            <span className="text-[5.2px] font-bold tracking-[0.14em] text-[#d5c392] uppercase mt-0.5 leading-none">
              HAVENSTONE
            </span>
          </div>
        );
      default:
        return (
          <div className={`${overrideColor || 'bg-blue-600'} w-13 h-13 rounded-2xl flex items-center justify-center font-extrabold text-white text-lg shadow-md select-none pointer-events-none uppercase`}>
            {iconType === 'generic' ? (id ? id[0] : 'A') : (iconType ? iconType[0] : 'A')}
          </div>
        );
    }
  };

  const handleIconClick = (appId: string) => {
    if (isJiggleMode) return;
    onAppClick(appId);
  };

  // Long press timer ref helper
  const pressTimer = React.useRef<NodeJS.Timeout | null>(null);

  const handlePointerDown = () => {
    if (isJiggleMode) return;
    pressTimer.current = setTimeout(() => {
      setIsJiggleMode(true);
    }, 850);
  };

  const handlePointerUp = () => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
    }
  };

  const activePageAppsList = homePages[currentPage] || [];

  return (
    <div 
      className="flex flex-col h-full justify-between pb-4 select-none relative" 
      id="home_screen_dashboard_wrapper"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
    >
      
      {/* Done Editing (Jiggle Mode Indicator Overlay) */}
      {isJiggleMode && (
        <div className="absolute top-2 inset-x-4 flex justify-between items-center z-50">
          <span className="text-[10px] bg-black/60 backdrop-blur-md text-amber-400 font-extrabold px-2.5 py-1 rounded-full border border-amber-450/40 animate-pulse font-mono leading-none flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span> JIGGLE MODE ACTIVE
          </span>
          <button 
            id="exit_jiggle_mode_btn"
            onClick={() => setIsJiggleMode(false)}
            className="bg-emerald-500/85 hover:bg-emerald-600 text-white font-black text-[10px] px-3 py-1 rounded-full shadow-lg border border-emerald-450/30 transition active:scale-95 leading-none cursor-pointer"
          >
            Done
          </button>
        </div>
      )}

      {/* Top Rows: Widgets area (Only visible on first page to match classic layout) */}
      {currentPage === 0 && (
        <div className="px-4.5 pt-4.5 grid grid-cols-2 gap-4 shrink-0 transition-all duration-300 animate-fadeIn" id="homescreen_widgets">
          <WidgetClock onClick={() => handleIconClick('clock')} />
          <WidgetCalendar events={events} onClick={() => handleIconClick('calendar')} />
        </div>
      )}

      {/* Grid Apps Body with sliding transitions */}
      <div className={`flex-1 relative overflow-hidden flex flex-col min-h-0 ${currentPage !== 0 ? 'mt-8' : ''}`} id="swipe_viewport">
        <AnimatePresence initial={false} custom={directionRef.current} mode="popLayout">
          <motion.div
            key={currentPage}
            custom={directionRef.current}
            variants={{
              enter: (dir: number) => ({
                x: dir > 0 ? 320 : dir < 0 ? -320 : 0,
                opacity: 0
              }),
              center: {
                x: 0,
                opacity: 1
              },
              exit: (dir: number) => ({
                x: dir > 0 ? -320 : dir < 0 ? 320 : 0,
                opacity: 0
              })
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: { type: "spring", stiffness: 350, damping: 32 },
              opacity: { duration: 0.15 }
            }}
            className="px-4.5 pt-2 grid grid-cols-4 gap-y-4 gap-x-4 auto-rows-max flex-1 overflow-y-auto align-content-start z-10 relative h-full w-full" 
            id="app_grid"
          >
            {activePageAppsList.map((appId, slotIdx) => {
              if (appId) {
                const meta = getAppMetadata(appId);
                return (
                  <div 
                    id={`homescreen_app_wrapper_${appId}`}
                    key={`app_slot_${appId}`}
                    draggable={isJiggleMode}
                    onDragStart={(e) => handleDragStart(e, appId, currentPage, slotIdx)}
                    onDragEnd={handleDragEnd}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDropToIcon(e, appId, currentPage, slotIdx)}
                    onPointerDown={handlePointerDown}
                    onPointerUp={handlePointerUp}
                    onPointerLeave={handlePointerUp}
                    onClick={() => handleIconClick(appId)}
                    className={`flex flex-col items-center gap-1 group relative cursor-pointer select-none ${isJiggleMode ? 'animate-jiggle' : ''}`}
                  >
                    {renderAppIconGraphics(appId, meta.iconType, meta.iconColor)}
                    
                    <span
                      className={`text-[9.5px] font-semibold truncate max-w-full tracking-wide scale-100 group-hover:scale-102 transition duration-100 font-sans ${
                        darkLabels
                          ? 'text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]'
                          : 'text-zinc-800'
                      }`}
                    >
                      {meta.name}
                    </span>

                    {/* Red subtraction minus indicator inside Jiggle Mode */}
                    {isJiggleMode && (
                      <div className="absolute top-[-4px] left-[-3px] w-4.5 h-4.5 rounded-full bg-rose-500 border border-white flex items-center justify-center text-white scale-100 active:scale-90 transition z-50">
                        <span className="w-2 h-0.5 bg-white rounded-full"></span>
                      </div>
                    )}
                  </div>
                );
              } else {
                return (
                  <div 
                    id={`homescreen_empty_wrapper_${slotIdx}`}
                    key={`empty_slot_${slotIdx}`}
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDropToIcon(e, null, currentPage, slotIdx)}
                    className={`flex flex-col items-center justify-center gap-1 relative w-full h-[64px] rounded-2xl transition border ${isJiggleMode ? 'border-dashed border-zinc-300 bg-black/5 hover:bg-black/10' : 'border-transparent'}`}
                  >
                    {/* Invisible spaces or dashed placeholders inside jiggle mode */}
                  </div>
                );
              }
            })}

            {/* Dynamic Gutter overlay zones during Dragover to slip into next drawer */}
            {isJiggleMode && (
              <>
                <div 
                  id="gutter_drag_left"
                  className="absolute left-0 top-12 bottom-12 w-6 h-[80%] z-40 bg-white/5 opacity-0 hover:opacity-20 border-r border-white/20 flex items-center justify-center text-[10px] font-black pointer-events-auto rounded-r-xl"
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (currentPage > 0) {
                      setCurrentPage(prev => prev - 1);
                    }
                  }}
                >
                  ◀
                </div>
                <div 
                  id="gutter_drag_right"
                  className="absolute right-0 top-12 bottom-12 w-6 h-[80%] z-40 bg-white/5 opacity-0 hover:opacity-20 border-l border-white/20 flex items-center justify-center text-[10px] font-black pointer-events-auto rounded-l-xl"
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (currentPage < homePages.length - 1) {
                      setCurrentPage(prev => prev + 1);
                    }
                  }}
                >
                  ▶
                </div>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Small Pagination Indicator dot row */}
      <div className="flex justify-center gap-1.5 py-2 shrink-0 z-10" id="pagination_dots">
        {homePages.map((_, index) => (
          <button
            key={index}
            onClick={() => setCurrentPage(index)}
            className={`w-1.5 h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
              currentPage === index
                ? darkLabels
                  ? 'bg-white scale-125'
                  : 'bg-zinc-800 scale-125'
                : darkLabels
                  ? 'bg-white/40'
                  : 'bg-zinc-400'
            }`}
          ></button>
        ))}
      </div>

      {/* Dock (Translucent blur dock) */}
      <div 
        id="homescreen_dock" 
        className="mx-4 bg-white/30 backdrop-blur-2xl border border-white/20 rounded-[35px] px-2 py-3.5 flex justify-around items-center shadow-sm shrink-0 z-10"
      >
        {dockApps.map(dapp => {
          const isMsg = dapp.id === 'messages' || dapp.iconType === 'messages';
          const badgeLabel =
            isMsg && unreadSmsCount > 0
              ? isGenericAndroid && !isSamsungZFold8 && unreadSmsCount > 99
                ? '99+'
                : String(unreadSmsCount)
              : null;
          return (
            <button
              id={`homescreen_app_${dapp.id}`}
              key={dapp.id}
              onClick={() => handleIconClick(dapp.id)}
              className="relative flex flex-col items-center hover:scale-105 active:scale-90 transition-transform cursor-pointer"
            >
              {renderAppIconGraphicDock(dapp.iconType)}
              {badgeLabel && (
                <span
                  id="messages_unread_badge"
                  className="absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1.5 rounded-full bg-[#FF3B30] text-white text-[10.5px] font-bold flex items-center justify-center shadow-md border border-white/25 tabular-nums leading-none"
                >
                  {badgeLabel}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
});

// Extracted dock visual helpers
const renderAppIconGraphicDock = (iconType: string) => {
  switch (iconType) {
    case 'phone':
      return (
        <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-emerald-400 to-emerald-600 flex items-center justify-center shadow-md select-none pointer-events-none">
          <Phone className="w-7 h-7 text-white fill-white/10" />
        </div>
      );
    case 'safari':
      return (
        <div className="w-13 h-13 rounded-2xl bg-white border border-zinc-100 flex items-center justify-center shadow-md select-none pointer-events-none">
          <div className="w-9 h-9 rounded-full border border-sky-100 bg-sky-50 flex items-center justify-center rotate-45 text-none">
            <Compass className="w-6 h-6 text-sky-600" />
          </div>
        </div>
      );
    case 'messages':
      return (
        <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-emerald-400 to-emerald-650 flex items-center justify-center shadow-md select-none pointer-events-none">
          <MessageSquare className="w-7 h-7 text-white fill-white" />
        </div>
      );
    case 'music':
      return (
        <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-rose-450 to-pink-600 flex items-center justify-center shadow-md select-none pointer-events-none">
          <Music className="w-7 h-7 text-white" />
        </div>
      );
    default:
      return <div className="w-13 h-13 bg-zinc-400 rounded-2xl"></div>;
  }
};
