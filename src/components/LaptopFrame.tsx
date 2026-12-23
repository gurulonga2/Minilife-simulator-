import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Wifi,
  Bluetooth,
  Volume2,
  Sun,
  Camera,
  Video,
  Lock,
  Fingerprint,
  ScanFace,
  Smartphone,
  Monitor,
  Cpu,
  HardDrive,
  MousePointer2,
  Check,
  X,
  Minus,
  Square,
  Settings as SettingsIcon,
  FileText,
  Presentation,
  Palette,
  PenTool,
  ShoppingBag,
  Car,
  Mail,
  MessageCircle,
  Globe,
  StickyNote,
  Calculator,
  Image as ImageIcon,
  Music,
  Folder,
  Database,
  Wallet,
  Landmark,
  Bitcoin,
  Tv,
  Share2,
  Briefcase,
  Wrench,
  Calendar,
  Clock,
  MapPin,
  LayoutGrid,
  Power,
  Cloud,
  UserPlus,
  Download,
  Loader2,
  KeyRound,
  Plane,
} from 'lucide-react';
import {
  ComputerSystemSpec,
  ALL_DESKTOP_APPS,
  COMPUTER_WALLPAPERS,
  canSystemCapture,
  getComputerWallpaperStyle,
  getProcessorLaunchMs,
  getProcessorSpeedLabel,
  getSystemBezelClass,
  getSystemColorMeta,
  readSystemFaceIdEnabled,
  readSystemFingerprintEnabled,
  readSystemPassword,
  readSystemSavedWindows,
  readSystemWallpaper,
  saveSystemWindowsState,
  setActiveSystemSpec,
  setSystemFaceIdEnabled,
  setSystemFingerprintEnabled,
  setSystemPassword,
  setSystemWallpaper,
  setTaskbarApps,
} from '../lib/computerSystem';
import {
  playCameraShutterSound,
  captureScreenToJpegBlob,
  startSyntheticScreenRecorder,
  SyntheticScreenRecorderHandle,
  triggerFileDownload,
} from '../lib/mediaCapture';
import { PaintApp, CorelDrawApp, WordApp, PowerPointApp } from './ComputerApps';

interface LaptopFrameProps {
  system: ComputerSystemSpec;
  taskbarApps: string[];
  systemWallpaper: string;
  faceIdEnabled: boolean;
  fingerprintEnabled: boolean;
  systemTime: Date;
  phoneFirstName: string;
  phoneLastName: string;
  onExitToPhone: () => void;
  onTriggerNotification: (title: string, body: string) => void;
  renderAppWindow: (appId: string) => React.ReactNode;
}

function getDesktopAppIcon(appId: string, className = 'w-5 h-5 text-white') {
  switch (appId) {
    case 'word':
      return <FileText className={className} />;
    case 'powerpoint':
      return <Presentation className={className} />;
    case 'paint':
      return <Palette className={className} />;
    case 'coreldraw':
      return <PenTool className={className} />;
    case 'shopit':
      return <ShoppingBag className={className} />;
    case 'polanco':
      return <Car className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'whatsapp':
      return <MessageCircle className={className} />;
    case 'safari':
      return <Globe className={className} />;
    case 'notes':
      return <StickyNote className={className} />;
    case 'calculator':
      return <Calculator className={className} />;
    case 'photos':
      return <ImageIcon className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'files':
      return <Folder className={className} />;
    case 'storage':
      return <Database className={className} />;
    case 'monipay':
      return <Wallet className={className} />;
    case 'polynational':
      return <Landmark className={className} />;
    case 'btcgo':
      return <Bitcoin className={className} />;
    case 'gobet':
      return <Plane className={className} />;
    case 'netflix':
      return <Tv className={className} />;
    case 'x':
      return <Share2 className={className} />;
    case 'facebook':
      return <Globe className={className} />;
    case 'metabusiness':
      return <Briefcase className={className} />;
    case 'garage':
      return <Wrench className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'maps':
      return <MapPin className={className} />;
    case 'settings':
      return <SettingsIcon className={className} />;
    case 'screenshot':
      return <Camera className={className} />;
    case 'screenrecord':
      return <Video className={className} />;
    default:
      return <LayoutGrid className={className} />;
  }
}

export const LaptopFrame: React.FC<LaptopFrameProps> = ({
  system,
  taskbarApps,
  systemWallpaper,
  faceIdEnabled,
  fingerprintEnabled,
  systemTime,
  phoneFirstName,
  phoneLastName,
  onExitToPhone,
  onTriggerNotification,
  renderAppWindow,
}) => {
  const isMac = system.brand === 'iMac' || system.osName === 'macOS';
  const isMouseOnly = system.inputMode === 'mouse-only';
  const hasCapture = canSystemCapture(system);
  const colorMeta = getSystemColorMeta(system.color);
  const bezelClass = getSystemBezelClass(system);

  const hasFaceIdHardware = system.biometrics === 'faceid' || system.biometrics === 'both';
  const hasFingerprintHardware = system.biometrics === 'fingerprint' || system.biometrics === 'both';
  const availableApps = ALL_DESKTOP_APPS.filter(
    (app) => hasCapture || (app.id !== 'screenshot' && app.id !== 'screenrecord')
  );

  // Per-system persistent biometrics & password
  const [localFaceId, setLocalFaceId] = useState<boolean>(
    () => readSystemFaceIdEnabled(system.id) || faceIdEnabled
  );
  const [localFingerprint, setLocalFingerprint] = useState<boolean>(
    () => readSystemFingerprintEnabled(system.id) || fingerprintEnabled
  );
  const [savedPassword, setSavedPassword] = useState<string>(() => readSystemPassword(system.id));
  const [activeWallpaper, setActiveWallpaper] = useState<string>(() => readSystemWallpaper(system.id));
  const [passwordDraft, setPasswordDraft] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');

  // Lock screen & setup wizard
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [pinInput, setPinInput] = useState('');
  const [lockError, setLockError] = useState('');
  const [isScanningFace, setIsScanningFace] = useState(false);

  const [setupMode, setSetupMode] = useState<'choice' | 'new'>('choice');
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileEmail, setNewProfileEmail] = useState('');
  const [newProfileIcloud, setNewProfileIcloud] = useState('');
  const [setupError, setSetupError] = useState('');
  const [isSettingUp, setIsSettingUp] = useState(false);

  // Desktop & windowing state (persisted per system ID)
  const [selectedIconId, setSelectedIconId] = useState<string | null>(null);
  const [activeWindowId, setActiveWindowId] = useState<string | null>(
    () => readSystemSavedWindows(system.id).activeId
  );
  const [openWindowIds, setOpenWindowIds] = useState<string[]>(
    () => readSystemSavedWindows(system.id).openIds
  );
  const [isMaximized, setIsMaximized] = useState<boolean>(true);
  const [launchingApp, setLaunchingApp] = useState<{ id: string; name: string } | null>(null);
  const [settingsTab, setSettingsTab] = useState<
    'general' | 'display' | 'taskbar' | 'biometrics' | 'about'
  >('general');
  const [startMenuOpen, setStartMenuOpen] = useState(false);

  // System controls inside Settings (NO control panel!)
  const [wifiOn, setWifiOn] = useState(true);
  const [btOn, setBtOn] = useState(true);
  const [brightness, setBrightness] = useState(100);
  const [volume, setVolume] = useState(75);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [screenshotFlash, setScreenshotFlash] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Virtual Mouse Cursor & Trackpad (move, double-tap to open, double-tap-and-hold to scroll)
  const screenRef = useRef<HTMLDivElement>(null);
  const screenContentRef = useRef<HTMLDivElement>(null);
  const recorderRef = useRef<SyntheticScreenRecorderHandle | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number }>({ x: 50, y: 45 });
  const [isTrackpadMoving, setIsTrackpadMoving] = useState(false);
  const [isTrackpadScrolling, setIsTrackpadScrolling] = useState(false);
  const lastTrackpadPointRef = useRef<{ x: number; y: number } | null>(null);
  const trackpadDownPointRef = useRef<{ x: number; y: number } | null>(null);
  const trackpadMovedDistRef = useRef<number>(0);
  const lastTrackpadTapTimeRef = useRef<number>(0);
  const trackpadScrollModeRef = useRef<boolean>(false);
  const sliderDragRef = useRef<{
    input: HTMLInputElement;
    rect: DOMRect;
    cursorXPercent: number;
  } | null>(null);
  const lastClickRef = useRef<{ time: number; targetId: string | null }>({ time: 0, targetId: null });
  const lastVirtualClickTimeRef = useRef<number>(0);
  const launchTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2200);
  }, []);

  // Reload per-system persisted state when switching systems
  useEffect(() => {
    const saved = readSystemSavedWindows(system.id);
    setOpenWindowIds(saved.openIds);
    setActiveWindowId(saved.activeId);
    setLocalFaceId(readSystemFaceIdEnabled(system.id));
    setLocalFingerprint(readSystemFingerprintEnabled(system.id));
    setSavedPassword(readSystemPassword(system.id));
    setActiveWallpaper(readSystemWallpaper(system.id));
  }, [system.id]);

  // Keep active wallpaper synchronized if external prop updates for this system
  useEffect(() => {
    const scoped = readSystemWallpaper(system.id);
    if (scoped && scoped !== activeWallpaper) {
      setActiveWallpaper(scoped);
    }
  }, [systemWallpaper, system.id, activeWallpaper]);

  // Persist open & active windows automatically on every change
  useEffect(() => {
    saveSystemWindowsState(openWindowIds, activeWindowId, system.id);
  }, [openWindowIds, activeWindowId, system.id]);

  useEffect(() => {
    if (!isRecording) {
      setRecordSeconds(0);
      return;
    }
    const id = window.setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [isRecording]);

  useEffect(() => {
    return () => {
      if (launchTimerRef.current) window.clearTimeout(launchTimerRef.current);
      if (recorderRef.current) {
        recorderRef.current.cleanup();
        recorderRef.current = null;
      }
    };
  }, []);

  const handleTakeScreenshot = useCallback(async () => {
    if (!hasCapture) {
      showToast('Screenshot requires macOS or Core i7+');
      return;
    }
    const el = screenRef.current;
    if (!el) return;
    playCameraShutterSound(volume);
    setScreenshotFlash(true);
    window.setTimeout(() => setScreenshotFlash(false), 180);
    try {
      const result = await captureScreenToJpegBlob(el, {
        ignoreControlCenter: false,
        ignoreDynamicIsland: true,
        scale: isMac ? 1.5 : 1.25,
        jpegQuality: 0.9,
      });
      if (result?.blob) {
        const url = URL.createObjectURL(result.blob);
        triggerFileDownload(url, `${system.brand.toLowerCase()}-screenshot-${Date.now()}.jpg`);
        window.setTimeout(() => URL.revokeObjectURL(url), 4000);
        showToast(`Screenshot saved (${system.brand} ${system.osName})`);
        onTriggerNotification('Screenshot', `Captured on ${system.brand} (${system.processor}).`);
      } else {
        showToast('Screenshot already in progress');
      }
    } catch {
      showToast('Unable to capture screenshot');
    }
  }, [hasCapture, isMac, onTriggerNotification, showToast, system.brand, system.osName, system.processor, volume]);

  const handleToggleRecording = useCallback(() => {
    if (!hasCapture) {
      showToast('Screen Record requires macOS or Core i7+');
      return;
    }
    if (isRecording) {
      setIsRecording(false);
      if (recorderRef.current) {
        recorderRef.current.stop();
        recorderRef.current = null;
      }
      showToast('Saving screen recording...');
      return;
    }
    const el = screenRef.current;
    if (!el) return;
    try {
      const handle = startSyntheticScreenRecorder(
        el,
        (blob, mimeType) => {
          const ext = mimeType.includes('webm') ? 'webm' : 'mp4';
          const url = URL.createObjectURL(blob);
          triggerFileDownload(url, `${system.brand.toLowerCase()}-recording-${Date.now()}.${ext}`);
          window.setTimeout(() => URL.revokeObjectURL(url), 4000);
          showToast('Screen recording saved');
          onTriggerNotification('Screen Record', `Saved recording from ${system.brand}.`);
        },
        () => {
          setIsRecording(false);
          recorderRef.current = null;
          showToast('Screen recording failed');
        }
      );
      recorderRef.current = handle;
      setIsRecording(true);
      showToast('Screen recording started');
    } catch {
      showToast('Screen recording is not supported in this browser');
    }
  }, [hasCapture, isRecording, onTriggerNotification, showToast, system.brand]);

  const launchProgram = useCallback(
    (appId: string) => {
      setStartMenuOpen(false);
      if (appId === 'screenshot') {
        void handleTakeScreenshot();
        return;
      }
      if (appId === 'screenrecord') {
        handleToggleRecording();
        return;
      }
      const meta = ALL_DESKTOP_APPS.find((a) => a.id === appId);
      const name = meta?.name || appId;
      if (openWindowIds.includes(appId)) {
        setActiveWindowId(appId);
        return;
      }
      const ms = getProcessorLaunchMs(system.processor);
      setLaunchingApp({ id: appId, name });
      if (launchTimerRef.current) window.clearTimeout(launchTimerRef.current);
      launchTimerRef.current = window.setTimeout(() => {
        setOpenWindowIds((prev) => (prev.includes(appId) ? prev : [...prev, appId]));
        setActiveWindowId(appId);
        setLaunchingApp(null);
      }, ms);
    },
    [handleTakeScreenshot, handleToggleRecording, openWindowIds, system.processor]
  );

  const closeWindow = useCallback((appId: string) => {
    setOpenWindowIds((prev) => {
      const next = prev.filter((id) => id !== appId);
      setActiveWindowId((curr) => (curr === appId ? (next.length > 0 ? next[next.length - 1] : null) : curr));
      return next;
    });
  }, []);

  const handleDesktopIconPress = useCallback(
    (appId: string) => {
      setSelectedIconId(appId);
      const now = Date.now();
      if (lastClickRef.current.targetId === appId && now - lastClickRef.current.time < 420) {
        lastClickRef.current = { time: 0, targetId: null };
        launchProgram(appId);
      } else {
        lastClickRef.current = { time: now, targetId: appId };
      }
    },
    [launchProgram]
  );

  const getElementUnderCursor = useCallback(
    (clientX: number, clientY: number): HTMLElement | null => {
      const contentEl = screenContentRef.current;
      const prevPointerEvents = contentEl ? contentEl.style.pointerEvents : '';
      if (contentEl && isMouseOnly) {
        contentEl.style.pointerEvents = 'auto';
      }
      try {
        return document.elementFromPoint(clientX, clientY) as HTMLElement | null;
      } finally {
        if (contentEl && isMouseOnly) {
          contentEl.style.pointerEvents = prevPointerEvents;
        }
      }
    },
    [isMouseOnly]
  );

  const scrollElementUnderCursor = useCallback(
    (dx: number, dy: number) => {
      const screenEl = screenRef.current;
      if (!screenEl) return;
      const rect = screenEl.getBoundingClientRect();
      const clientX = rect.left + (cursorPos.x / 100) * rect.width;
      const clientY = rect.top + (cursorPos.y / 100) * rect.height;

      let node = getElementUnderCursor(clientX, clientY);
      while (node && screenEl.contains(node)) {
        const cs = window.getComputedStyle(node);
        const canScrollY =
          (cs.overflowY === 'auto' || cs.overflowY === 'scroll' || cs.overflowY === 'overlay') &&
          node.scrollHeight > node.clientHeight + 1;
        const canScrollX =
          (cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.overflowX === 'overlay') &&
          node.scrollWidth > node.clientWidth + 1;
        if (canScrollY || canScrollX) {
          if (canScrollY) node.scrollTop -= dy * 1.9;
          if (canScrollX) node.scrollLeft -= dx * 1.9;
          return;
        }
        node = node.parentElement;
      }
    },
    [cursorPos, getElementUnderCursor]
  );

  const updateRangeInputFromClientX = useCallback((input: HTMLInputElement, clientX: number) => {
    const rect = input.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const min = input.min !== '' ? Number(input.min) : 0;
    const max = input.max !== '' ? Number(input.max) : 100;
    const stepAttr = input.step;
    const raw = min + ratio * (max - min);
    let nextVal = raw;
    if (stepAttr !== 'any') {
      const step = stepAttr !== '' && Number(stepAttr) > 0 ? Number(stepAttr) : 1;
      const decimals = (stepAttr.split('.')[1] || '').length;
      nextVal = Math.min(max, Math.max(min, min + Math.round((raw - min) / step) * step));
      nextVal = decimals > 0 ? Number(nextVal.toFixed(decimals)) : nextVal;
    }
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
    if (nativeSetter) {
      nativeSetter.call(input, String(nextVal));
    } else {
      input.value = String(nextVal);
    }
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, []);

  const fireVirtualClickAtCursor = useCallback(
    (isRightClick = false, forceOpenDesktopApp = false, bypassDebounce = false) => {
      if (!isRightClick && !bypassDebounce) {
        const now = Date.now();
        if (now - lastVirtualClickTimeRef.current < 240) {
          return;
        }
        lastVirtualClickTimeRef.current = now;
      }
      const screenEl = screenRef.current;
      if (!screenEl) return;
      const rect = screenEl.getBoundingClientRect();
      const clientX = rect.left + (cursorPos.x / 100) * rect.width;
      const clientY = rect.top + (cursorPos.y / 100) * rect.height;

      const el = getElementUnderCursor(clientX, clientY);
      if (!el || !screenEl.contains(el)) return;

      if (isRightClick) {
        const ctx = new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          clientX,
          clientY,
          button: 2,
        });
        el.dispatchEvent(ctx);
        showToast('Right-click menu');
        return;
      }

      if (el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'range') {
        el.focus?.();
        updateRangeInputFromClientX(el as HTMLInputElement, clientX);
        return;
      }

      const iconBtn = el.closest('[data-desktop-app-id]') as HTMLElement | null;
      if (iconBtn) {
        const appId = iconBtn.getAttribute('data-desktop-app-id');
        if (appId) {
          if (forceOpenDesktopApp) {
            setSelectedIconId(appId);
            launchProgram(appId);
          } else {
            handleDesktopIconPress(appId);
          }
          return;
        }
      }

      const contentEl = screenContentRef.current;
      const prevPe = contentEl ? contentEl.style.pointerEvents : '';
      if (contentEl && isMouseOnly) {
        contentEl.style.pointerEvents = 'auto';
      }
      try {
        el.focus?.();
        el.click();
      } finally {
        if (contentEl && isMouseOnly) {
          contentEl.style.pointerEvents = prevPe;
        }
      }
    },
    [cursorPos, getElementUnderCursor, handleDesktopIconPress, isMouseOnly, launchProgram, showToast, updateRangeInputFromClientX]
  );

  // Allow tapping the physical Left arrow key once to click/open under the cursor (when not typing)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const active = document.activeElement as HTMLElement | null;
      if (
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      fireVirtualClickAtCursor(false, true, true);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [fireVirtualClickAtCursor]);

  // Trackpad pointer handlers:
  // - Single drag moves cursor smoothly
  // - Double tap opens the app / clicks element under cursor (or sets slider position)
  // - Double tap & hold + drag scrubs a range slider or scrolls the view under the cursor
  const handleTrackpadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const now = Date.now();
    const isSecondTap = now - lastTrackpadTapTimeRef.current < 480;
    lastTrackpadPointRef.current = { x: e.clientX, y: e.clientY };
    trackpadDownPointRef.current = { x: e.clientX, y: e.clientY };
    trackpadMovedDistRef.current = 0;

    if (isSecondTap) {
      const screenEl = screenRef.current;
      if (screenEl) {
        const sRect = screenEl.getBoundingClientRect();
        const clientX = sRect.left + (cursorPos.x / 100) * sRect.width;
        const clientY = sRect.top + (cursorPos.y / 100) * sRect.height;
        const el = getElementUnderCursor(clientX, clientY);
        if (el && screenEl.contains(el) && el.tagName === 'INPUT' && (el as HTMLInputElement).type === 'range') {
          const rangeEl = el as HTMLInputElement;
          sliderDragRef.current = {
            input: rangeEl,
            rect: rangeEl.getBoundingClientRect(),
            cursorXPercent: cursorPos.x,
          };
          trackpadScrollModeRef.current = false;
          setIsTrackpadScrolling(false);
          setIsTrackpadMoving(true);
          rangeEl.focus?.();
          updateRangeInputFromClientX(rangeEl, clientX);
          return;
        }
      }
      sliderDragRef.current = null;
      trackpadScrollModeRef.current = true;
      setIsTrackpadScrolling(true);
      setIsTrackpadMoving(false);
    } else {
      sliderDragRef.current = null;
      trackpadScrollModeRef.current = false;
      setIsTrackpadScrolling(false);
      setIsTrackpadMoving(true);
    }
  };

  const handleTrackpadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!lastTrackpadPointRef.current) return;
    const dx = e.clientX - lastTrackpadPointRef.current.x;
    const dy = e.clientY - lastTrackpadPointRef.current.y;
    lastTrackpadPointRef.current = { x: e.clientX, y: e.clientY };
    trackpadMovedDistRef.current += Math.hypot(dx, dy);

    const activeSlider = sliderDragRef.current;
    if (activeSlider) {
      const screenEl = screenRef.current;
      if (screenEl) {
        const sRect = screenEl.getBoundingClientRect();
        const scaleX = (100 / sRect.width) * 1.45;
        const minPct = Math.max(0.5, ((activeSlider.rect.left - sRect.left) / sRect.width) * 100);
        const maxPct = Math.min(98.5, ((activeSlider.rect.right - sRect.left) / sRect.width) * 100);
        const nextPct = Math.max(minPct, Math.min(maxPct, activeSlider.cursorXPercent + dx * scaleX));
        activeSlider.cursorXPercent = nextPct;
        const nextClientX = sRect.left + (nextPct / 100) * sRect.width;
        setCursorPos((prev) => ({ ...prev, x: nextPct }));
        updateRangeInputFromClientX(activeSlider.input, nextClientX);
      }
      return;
    }

    if (trackpadScrollModeRef.current) {
      scrollElementUnderCursor(dx, dy);
      return;
    }

    const rect = screenRef.current?.getBoundingClientRect();
    const scaleX = rect ? (100 / rect.width) * 2.0 : 0.25;
    const scaleY = rect ? (100 / rect.height) * 2.0 : 0.35;
    setCursorPos((prev) => ({
      x: Math.max(0.5, Math.min(98.5, prev.x + dx * scaleX)),
      y: Math.max(0.5, Math.min(98.5, prev.y + dy * scaleY)),
    }));
  };

  const handleTrackpadPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasSliderDrag = !!sliderDragRef.current;
    const wasScrollMode = trackpadScrollModeRef.current;
    const moved = trackpadMovedDistRef.current;

    sliderDragRef.current = null;
    trackpadScrollModeRef.current = false;
    setIsTrackpadScrolling(false);
    setIsTrackpadMoving(false);
    lastTrackpadPointRef.current = null;
    trackpadDownPointRef.current = null;

    if (wasSliderDrag) {
      lastTrackpadTapTimeRef.current = 0;
      return;
    }

    if (moved < 15) {
      if (wasScrollMode) {
        // Quick double-tap -> immediately open desktop app or click element under cursor
        lastTrackpadTapTimeRef.current = 0;
        fireVirtualClickAtCursor(false, true);
      } else {
        // Record first tap timestamp for upcoming double-tap or double-tap-and-hold scroll
        lastTrackpadTapTimeRef.current = Date.now();
      }
    } else if (wasScrollMode) {
      lastTrackpadTapTimeRef.current = 0;
    }
  };

  // Setup Wizard Actions
  const handleContinueFromPhone = () => {
    setIsSettingUp(true);
    window.setTimeout(() => {
      const fullName = `${phoneFirstName} ${phoneLastName}`.trim() || 'User';
      const email =
        localStorage.getItem('gmail_email') ||
        localStorage.getItem('ios_email') ||
        `${phoneFirstName.toLowerCase() || 'user'}@gmail.com`;
      setActiveSystemSpec({
        ...system,
        profileSetupComplete: true,
        profileMode: 'phone',
        profileName: fullName,
        profileEmail: email,
        ...(isMac ? { profileIcloudEmail: localStorage.getItem('icloud_email') || `${phoneFirstName.toLowerCase() || 'user'}@icloud.com` } : {}),
      });
      setIsSettingUp(false);
      onTriggerNotification(
        `${system.brand} ${system.osName}`,
        `Synced data from phone for ${fullName}.`
      );
    }, 650);
  };

  const handleCreateNewProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim() || !newProfileEmail.trim()) {
      setSetupError('Please enter a name and email address.');
      return;
    }
    if (isMac && !newProfileIcloud.trim()) {
      setSetupError('Please enter an iCloud email for this iMac.');
      return;
    }
    setSetupError('');
    setIsSettingUp(true);
    window.setTimeout(() => {
      // Clear non-Shopit/Polanco computer-local workspace keys while strictly preserving Shopit & Polanco
      const keepPrefixes = [
        'shopit_',
        'polanco_',
        'storage_inventory',
        'active_computer_system',
        'computer_system_',
        'ios_passcode',
      ];
      try {
        const keysToReset: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k) continue;
          if (k.startsWith('comp_word_') || k.startsWith('comp_ppt_')) {
            keysToReset.push(k);
          } else if (
            !keepPrefixes.some((p) => k.startsWith(p)) &&
            (k === 'gmail_draft' || k === 'ios_notes_draft')
          ) {
            keysToReset.push(k);
          }
        }
        keysToReset.forEach((k) => localStorage.removeItem(k));
      } catch {}

      setActiveSystemSpec({
        ...system,
        profileSetupComplete: true,
        profileMode: 'new',
        profileName: newProfileName.trim(),
        profileEmail: newProfileEmail.trim(),
        ...(isMac ? { profileIcloudEmail: newProfileIcloud.trim() } : { profileIcloudEmail: undefined }),
      });
      setIsSettingUp(false);
      onTriggerNotification(
        `${system.brand} ${system.osName}`,
        `Fresh profile created. Shopit & Polanco preserved.`
      );
    }, 650);
  };

  // Unlock handler
  const handlePasswordUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const activePass = readSystemPassword(system.id) || localStorage.getItem('ios_passcode') || '';
    if (!activePass || pinInput === activePass) {
      setIsLocked(false);
      setPinInput('');
      setLockError('');
    } else {
      setLockError('Incorrect password');
      setPinInput('');
    }
  };

  const handleInstantFingerprintUnlock = () => {
    // Instant zero-animation unlock like Samsung
    setIsLocked(false);
    setPinInput('');
    setLockError('');
  };

  const handleFaceIdUnlock = () => {
    setIsScanningFace(true);
    window.setTimeout(() => {
      setIsScanningFace(false);
      setIsLocked(false);
      setPinInput('');
      setLockError('');
    }, 450);
  };

  const handleSaveSystemPassword = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = passwordDraft.trim();
    if (!trimmed) {
      showToast('Enter a password first');
      return;
    }
    if (passwordConfirm && passwordConfirm.trim() !== trimmed) {
      showToast('Passwords do not match');
      return;
    }
    setSystemPassword(trimmed, system.id);
    setSavedPassword(trimmed);
    setPasswordDraft('');
    setPasswordConfirm('');
    showToast('System password saved');
  };

  const handleRemoveSystemPassword = () => {
    setSystemPassword('', system.id);
    setSavedPassword('');
    setPasswordDraft('');
    setPasswordConfirm('');
    showToast('System password removed');
  };

  const toggleTaskbarApp = (appId: string) => {
    const next = taskbarApps.includes(appId)
      ? taskbarApps.filter((id) => id !== appId)
      : [...taskbarApps, appId];
    setTaskbarApps(next);
  };

  const clockStr = systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = systemTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  const taskbarClass = isMac
    ? 'mx-auto mb-1.5 px-2.5 py-1.5 rounded-2xl bg-white/18 backdrop-blur-xl border border-white/25 shadow-2xl w-fit max-w-[96%]'
    : system.osName === 'Windows 11'
      ? 'w-full px-3 py-1.5 bg-slate-900/75 backdrop-blur-xl border-t border-white/15 justify-center'
      : system.osName === 'Windows 7'
        ? 'w-full px-2 py-1 bg-sky-950/75 backdrop-blur-lg border-t border-sky-200/35 justify-between'
        : 'w-full px-2 py-1 bg-zinc-950/90 border-t border-white/10 justify-between';

  const renderSettingsContent = () => (
    <div className="w-full h-full flex bg-zinc-950 text-white overflow-hidden">
      {/* Sidebar */}
      <aside className="w-44 shrink-0 bg-zinc-900/90 border-r border-white/10 p-3 flex flex-col gap-1">
        <div className="px-2 pb-2 mb-1 border-b border-white/10">
          <div className="text-[11px] font-black tracking-wide text-white truncate">
            {isMac ? 'System Settings' : 'Settings'}
          </div>
          <div className="text-[9px] text-zinc-400 truncate">
            {system.brand} · {system.osName}
          </div>
        </div>
        {[
          { id: 'general' as const, label: 'Controls & Capture', icon: <Wifi className="w-3.5 h-3.5" /> },
          { id: 'display' as const, label: 'Wallpapers (9)', icon: <ImageIcon className="w-3.5 h-3.5" /> },
          { id: 'taskbar' as const, label: 'Add to Taskbar', icon: <LayoutGrid className="w-3.5 h-3.5" /> },
          { id: 'biometrics' as const, label: 'Password & Security', icon: <KeyRound className="w-3.5 h-3.5" /> },
          { id: 'about' as const, label: 'System Specs', icon: <Cpu className="w-3.5 h-3.5" /> },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSettingsTab(item.id)}
            className={`flex items-center gap-2 px-2.5 py-2 rounded-lg text-[11px] font-semibold text-left transition cursor-pointer ${
              settingsTab === item.id
                ? 'bg-sky-600 text-white'
                : 'text-zinc-300 hover:bg-white/5'
            }`}
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </button>
        ))}

        <div className="mt-auto pt-2 border-t border-white/10 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setIsLocked(true)}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[10.5px] font-semibold text-amber-300 hover:bg-amber-500/10 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" /> Lock Screen
          </button>
          <button
            type="button"
            onClick={onExitToPhone}
            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[10.5px] font-semibold text-emerald-300 hover:bg-emerald-500/10 cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5" /> Switch to Phone
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 overflow-y-auto p-4 space-y-4">
        {settingsTab === 'general' && (
          <>
            <div>
              <h3 className="text-sm font-black text-white">System Controls</h3>
              <p className="text-[10px] text-zinc-400">
                All quick controls live inside Settings on this {system.osName} system.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setWifiOn((v) => !v)}
                className={`p-3 rounded-xl border flex items-center justify-between transition cursor-pointer ${
                  wifiOn
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                    : 'bg-zinc-900 border-white/10 text-zinc-400'
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-bold">
                  <Wifi className="w-4 h-4" /> Wi-Fi
                </span>
                <span className="text-[10px] font-black uppercase">{wifiOn ? 'On' : 'Off'}</span>
              </button>
              <button
                type="button"
                onClick={() => setBtOn((v) => !v)}
                className={`p-3 rounded-xl border flex items-center justify-between transition cursor-pointer ${
                  btOn
                    ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                    : 'bg-zinc-900 border-white/10 text-zinc-400'
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-bold">
                  <Bluetooth className="w-4 h-4" /> Bluetooth
                </span>
                <span className="text-[10px] font-black uppercase">{btOn ? 'On' : 'Off'}</span>
              </button>
            </div>

            <div className="bg-zinc-900 border border-white/10 rounded-xl p-3 space-y-3">
              <label className="block space-y-1">
                <span className="flex items-center justify-between text-[11px] font-bold text-zinc-200">
                  <span className="flex items-center gap-1.5">
                    <Sun className="w-3.5 h-3.5 text-amber-300" /> Brightness
                  </span>
                  <span>{brightness}%</span>
                </span>
                <input
                  type="range"
                  min={35}
                  max={100}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full accent-sky-500"
                />
              </label>
              <label className="block space-y-1">
                <span className="flex items-center justify-between text-[11px] font-bold text-zinc-200">
                  <span className="flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5 text-emerald-300" /> Volume
                  </span>
                  <span>{volume}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </label>
            </div>

            {hasCapture ? (
              <div className="bg-zinc-900 border border-white/10 rounded-xl p-3 space-y-2">
                <div className="text-[11px] font-black text-white flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-sky-400" /> Screenshot & Screen Record
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleTakeScreenshot}
                    className="py-2.5 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" /> Screenshot
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleRecording}
                    className={`py-2.5 px-3 rounded-lg text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      isRecording ? 'bg-rose-600 hover:bg-rose-500' : 'bg-zinc-800 hover:bg-zinc-700'
                    }`}
                  >
                    <Video className="w-3.5 h-3.5" />
                    {isRecording ? `Stop (${recordSeconds}s)` : 'Screen Record'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-zinc-900/60 border border-white/10 rounded-xl p-3 text-[10.5px] text-zinc-400">
                Screenshot & Screen Record require macOS (iMac) or Intel Core i7 and above on Windows.
                Current processor: <strong className="text-zinc-200">{system.processor}</strong>.
              </div>
            )}
          </>
        )}

        {settingsTab === 'display' && (
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-black text-white">Default System Wallpapers</h3>
              <p className="text-[10px] text-zinc-400">Select one of the 9 built-in desktop wallpapers.</p>
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {COMPUTER_WALLPAPERS.map((wp) => {
                const selected = activeWallpaper === wp.style;
                return (
                  <button
                    key={wp.id}
                    type="button"
                    onClick={() => {
                      setSystemWallpaper(wp.style, system.id);
                      setActiveWallpaper(wp.style);
                      showToast(`Wallpaper: ${wp.name}`);
                    }}
                    className={`rounded-xl overflow-hidden border-2 text-left transition cursor-pointer ${
                      selected ? 'border-sky-400 scale-[1.02]' : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="h-16 w-full" style={getComputerWallpaperStyle(wp.style)} />
                    <div className="px-2 py-1 bg-zinc-900 text-[9.5px] font-bold flex items-center justify-between">
                      <span className="truncate">{wp.name}</span>
                      {selected && <Check className="w-3 h-3 text-sky-400 shrink-0" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {settingsTab === 'taskbar' && (
          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-black text-white">Add to Taskbar</h3>
              <p className="text-[10px] text-zinc-400">
                Choose which apps stay pinned to the bottom {isMac ? 'Dock' : 'Taskbar'}.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {availableApps.map((app) => {
                const pinned = taskbarApps.includes(app.id);
                return (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => toggleTaskbarApp(app.id)}
                    className={`p-2 rounded-xl border flex items-center justify-between gap-2 transition cursor-pointer ${
                      pinned
                        ? 'bg-sky-500/15 border-sky-400/50 text-white'
                        : 'bg-zinc-900 border-white/10 text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className={`w-6 h-6 rounded-md bg-gradient-to-br ${app.accent} flex items-center justify-center shrink-0`}>
                        {getDesktopAppIcon(app.id, 'w-3.5 h-3.5 text-white')}
                      </span>
                      <span className="text-[10.5px] font-bold truncate">{app.name}</span>
                    </span>
                    <span className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${pinned ? 'bg-sky-500 text-white' : 'bg-white/10'}`}>
                      {pinned && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {settingsTab === 'biometrics' && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-black text-white">Password & Security</h3>
              <p className="text-[10px] text-zinc-400">
                Set a lock screen password for this {system.brand} and manage biometric unlock.
              </p>
            </div>

            <form
              onSubmit={handleSaveSystemPassword}
              className="bg-zinc-900 border border-white/10 rounded-xl p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-bold text-white">Login Password</span>
                </div>
                <span
                  className={`text-[9.5px] font-black uppercase ${
                    savedPassword ? 'text-emerald-400' : 'text-zinc-400'
                  }`}
                >
                  {savedPassword ? 'Password Set' : 'No Password'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="password"
                  value={passwordDraft}
                  onChange={(e) => setPasswordDraft(e.target.value)}
                  placeholder={savedPassword ? 'New password' : 'Create password'}
                  className="px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                />
                <input
                  type="password"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  placeholder="Confirm password"
                  className="px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                />
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold cursor-pointer"
                >
                  Save Password
                </button>
                {savedPassword && (
                  <button
                    type="button"
                    onClick={handleRemoveSystemPassword}
                    className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-rose-600/80 text-zinc-200 hover:text-white text-[11px] font-bold cursor-pointer"
                  >
                    Remove Password
                  </button>
                )}
              </div>
            </form>

            {(hasFaceIdHardware || hasFingerprintHardware) && (
              <div className="space-y-2.5">
                <div className="text-[11px] font-black text-zinc-300 uppercase tracking-wider">
                  Biometric Security
                </div>
                {hasFaceIdHardware && (
                  <div className="bg-zinc-900 border border-white/10 rounded-xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <ScanFace className="w-5 h-5 text-sky-400" />
                      <div>
                        <div className="text-xs font-bold text-white">Face ID Unlock</div>
                        <div className="text-[9.5px] text-zinc-400">
                          Use camera face recognition on Lock Screen
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !localFaceId;
                        setLocalFaceId(next);
                        setSystemFaceIdEnabled(next, system.id);
                        showToast(`Face ID ${next ? 'saved & enabled' : 'disabled'}`);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase cursor-pointer ${
                        localFaceId ? 'bg-emerald-500 text-black' : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {localFaceId ? 'Active' : 'Activate'}
                    </button>
                  </div>
                )}
                {hasFingerprintHardware && (
                  <div className="bg-zinc-900 border border-white/10 rounded-xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Fingerprint className="w-5 h-5 text-emerald-400" />
                      <div>
                        <div className="text-xs font-bold text-white">Fingerprint Sensor</div>
                        <div className="text-[9.5px] text-zinc-400">
                          Instant zero-animation unlock (Samsung-style)
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const next = !localFingerprint;
                        setLocalFingerprint(next);
                        setSystemFingerprintEnabled(next, system.id);
                        showToast(`Fingerprint ${next ? 'saved & enabled' : 'disabled'}`);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase cursor-pointer ${
                        localFingerprint ? 'bg-emerald-500 text-black' : 'bg-zinc-800 text-zinc-300'
                      }`}
                    >
                      {localFingerprint ? 'Active' : 'Activate'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {settingsTab === 'about' && (
          <div className="space-y-3">
            <h3 className="text-sm font-black text-white">System Specifications</h3>
            <div className="bg-zinc-900 border border-white/10 rounded-xl divide-y divide-white/5 text-xs">
              {[
                { label: 'Brand', value: system.brand },
                { label: 'Operating System', value: system.osName },
                { label: 'Processor', value: `${system.processor} (${getProcessorSpeedLabel(system.processor)})` },
                { label: 'Storage', value: system.storage },
                { label: 'Finish', value: colorMeta.label },
                { label: 'Input Mode', value: isMouseOnly ? 'Mouse Only' : 'Touch Screen & Mouse' },
                {
                  label: 'Biometrics Hardware',
                  value:
                    system.biometrics === 'both'
                      ? 'Face ID & Fingerprint'
                      : system.biometrics === 'faceid'
                        ? 'Face ID'
                        : system.biometrics === 'fingerprint'
                          ? 'Fingerprint'
                          : 'None',
                },
                { label: 'Screen Capture', value: hasCapture ? 'Supported' : 'Requires i7+ on Windows' },
                { label: 'Profile', value: `${system.profileName || phoneFirstName} (${system.profileEmail || 'synced'})` },
                ...(isMac && system.profileIcloudEmail
                  ? [{ label: 'iCloud', value: system.profileIcloudEmail }]
                  : []),
              ].map((row) => (
                <div key={row.label} className="px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-zinc-400">{row.label}</span>
                  <span className="font-bold text-white text-right">{row.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const renderWindowBody = (appId: string) => {
    if (appId === 'paint') return <PaintApp />;
    if (appId === 'coreldraw') return <CorelDrawApp />;
    if (appId === 'word') return <WordApp />;
    if (appId === 'powerpoint') return <PowerPointApp />;
    if (appId === 'settings') return renderSettingsContent();
    return (
      <div className="w-full h-full bg-zinc-950 overflow-hidden flex flex-col">
        {renderAppWindow(appId)}
      </div>
    );
  };

  const isClassicBezel =
    !isMac && (system.osName === 'Windows 7' || system.osName === 'Windows 8' || system.osName === 'Windows 9');
  const isLightBody =
    system.color === 'silver' || system.color === 'white' || system.color === 'gold';
  const deckKeyBg = isLightBody
    ? 'bg-zinc-600/95 border-zinc-800/50 text-white/85'
    : 'bg-zinc-900/95 border-black/80 text-zinc-300/80';
  const trackpadSurface = isLightBody
    ? 'bg-black/[0.06] border-black/20 hover:bg-black/[0.09]'
    : 'bg-black/25 border-white/10 hover:bg-black/35';

  const keyboardRows: { label: string; w: string }[][] = [
    [
      { label: 'esc', w: 'flex-[1.2]' },
      ...['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12'].map((k) => ({
        label: k,
        w: 'flex-1',
      })),
      { label: '⏻', w: 'flex-[1.1]' },
    ],
    [
      ...['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='].map((k) => ({
        label: k,
        w: 'flex-1',
      })),
      { label: '⌫', w: 'flex-[1.7]' },
    ],
    [
      { label: 'tab', w: 'flex-[1.5]' },
      ...['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']'].map((k) => ({
        label: k,
        w: 'flex-1',
      })),
      { label: '\\', w: 'flex-[1.2]' },
    ],
    [
      { label: 'caps', w: 'flex-[1.8]' },
      ...['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'"].map((k) => ({
        label: k,
        w: 'flex-1',
      })),
      { label: '↵', w: 'flex-[1.9]' },
    ],
    [
      { label: 'shift', w: 'flex-[2.2]' },
      ...['Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/'].map((k) => ({
        label: k,
        w: 'flex-1',
      })),
      { label: 'shift', w: 'flex-[2.4]' },
    ],
    [
      { label: isMac ? 'fn' : 'ctrl', w: 'flex-[1.1]' },
      { label: isMac ? '⌃' : 'fn', w: 'flex-[1]' },
      { label: isMac ? '⌥' : '⊞', w: 'flex-[1.1]' },
      { label: isMac ? '⌘' : 'alt', w: 'flex-[1.1]' },
      { label: '', w: 'flex-[5.2]' },
      { label: isMac ? '⌘' : 'alt', w: 'flex-[1.1]' },
      { label: 'ctrl', w: 'flex-[1.1]' },
      { label: '◀', w: 'flex-[0.9]' },
      { label: '▲▼', w: 'flex-[0.9]' },
      { label: '▶', w: 'flex-[0.9]' },
    ],
  ];

  return (
    <div id="laptop_system_container" className="w-full max-w-[940px] mx-auto px-3 py-2 select-none flex flex-col items-center">
      {/* Minimal external utility bar */}
      <div className="w-full max-w-[820px] flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2 text-[11px] text-zinc-300">
          <Monitor className="w-3.5 h-3.5 text-sky-400" />
          <span className="font-bold text-white">{system.brand}</span>
          <span className="text-zinc-500">·</span>
          <span>{system.osName}</span>
          <span className="text-zinc-500">·</span>
          <span className="text-zinc-400">{system.processor}</span>
          <span className="text-zinc-500">·</span>
          <span className="text-amber-300 text-[10px] font-bold uppercase">
            {isMouseOnly ? 'Mouse Only' : 'Touch + Mouse'}
          </span>
        </div>
        <button
          type="button"
          onClick={onExitToPhone}
          className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-[11px] font-bold text-white flex items-center gap-1.5 cursor-pointer"
        >
          <Smartphone className="w-3.5 h-3.5 text-emerald-400" /> Back to Phone
        </button>
      </div>

      {/* Clamshell Display Lid (Matches user's reference photos) */}
      <div className="w-full max-w-[780px] relative flex flex-col items-center">
        {/* Subtle raised webcam lip on modern Lenovo / Win 11 models */}
        {!isClassicBezel && !isMac && (
          <div className="w-40 h-1.5 rounded-t-md bg-[#0c0d10] border-t border-x border-zinc-700/80 z-20 -mb-[1px] flex items-center justify-center">
            <span className={`w-1.5 h-1 rounded-full ${isScanningFace ? 'bg-sky-400 animate-ping' : 'bg-red-500/80'}`} />
          </div>
        )}

        {/* Color-matched outer aluminum shell rim wrapping the matte-black glass bezel */}
        <div
          className="w-full p-[3px] pb-0 rounded-t-[14px] rounded-b-[4px] shadow-[0_24px_65px_rgba(0,0,0,0.85)] relative"
          style={{ background: colorMeta.frameBg }}
        >
          {/* Matte-black inner screen bezel (scales thick for Win 7-9, razor-thin for Win 11) */}
          <div
            className={`w-full bg-[#0b0c0e] relative transition-all ${bezelClass} ${
              isClassicBezel ? 'shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)]' : ''
            }`}
          >
            {/* Webcam dot centered in top bezel */}
            <div
              className={`absolute left-1/2 -translate-x-1/2 flex items-center justify-center z-20 ${
                isClassicBezel ? 'top-2.5 w-3 h-3 rounded-full bg-zinc-900 border border-zinc-700' : 'top-[2px] w-1.5 h-1.5 rounded-full bg-zinc-900'
              }`}
            >
              <div
                className={`rounded-full ${
                  isClassicBezel ? 'w-1.5 h-1.5' : 'w-1 h-1'
                } ${isScanningFace ? 'bg-sky-400 animate-ping' : 'bg-zinc-600'}`}
              />
            </div>

            {/* Subtle brand badge centered on bottom bezel chin */}
            <div className="absolute bottom-[3px] left-1/2 -translate-x-1/2 text-[7px] font-black tracking-[0.2em] uppercase text-zinc-400/75 pointer-events-none">
              {system.brand === 'iMac' ? 'Mac' : system.brand}
            </div>

            {/* Actual Screen Viewport */}
        <div
          ref={screenRef}
          id="laptop_screen_viewport"
          onMouseMove={(e) => {
            if (isMouseOnly) return;
            const rect = e.currentTarget.getBoundingClientRect();
            setCursorPos({
              x: ((e.clientX - rect.left) / rect.width) * 100,
              y: ((e.clientY - rect.top) / rect.height) * 100,
            });
          }}
          className="w-full aspect-[16/10] max-h-[540px] rounded-[8px] overflow-hidden relative bg-black cursor-none"
        >
          {/* Screen Content Wrapper (pointer-events-none when Mouse Only so user MUST use trackpad mouse!) */}
          <div
            ref={screenContentRef}
            className={`w-full h-full relative flex flex-col ${isMouseOnly ? 'pointer-events-none' : ''}`}
            style={getComputerWallpaperStyle(activeWallpaper)}
          >
            {/* Brightness dimmer overlay */}
            {brightness < 100 && (
              <div
                className="absolute inset-0 bg-black pointer-events-none z-50"
                style={{ opacity: (100 - brightness) / 115 }}
              />
            )}

            {/* Screenshot flash */}
            {screenshotFlash && (
              <div className="absolute inset-0 bg-white pointer-events-none z-50 opacity-85" />
            )}

            {/* Toast */}
            {toast && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-full bg-black/80 border border-white/20 text-[11px] font-bold text-white shadow-xl z-50">
                {toast}
              </div>
            )}

            {/* Active Screen Recording Badge */}
            {isRecording && (
              <div className="absolute top-2 right-2 px-2 py-1 rounded-full bg-rose-600/90 text-white text-[10px] font-black flex items-center gap-1.5 z-40">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                REC {recordSeconds}s
              </div>
            )}

            {/* POST-PURCHASE SETUP WIZARD */}
            {!system.profileSetupComplete ? (
              <div className="w-full h-full bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-6 pointer-events-auto z-40">
                <div className="w-full max-w-md bg-zinc-900 border border-white/15 rounded-2xl p-5 shadow-2xl space-y-4">
                  <div className="text-center space-y-1">
                    <div className="w-11 h-11 rounded-2xl bg-sky-600/20 border border-sky-400/40 flex items-center justify-center mx-auto mb-2">
                      <Monitor className="w-5 h-5 text-sky-400" />
                    </div>
                    <h2 className="text-base font-black text-white">
                      Welcome to {system.brand} ({system.osName})
                    </h2>
                    <p className="text-[11px] text-zinc-400">
                      {system.processor} · {system.storage} · {colorMeta.label}
                    </p>
                  </div>

                  {setupMode === 'choice' ? (
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        disabled={isSettingUp}
                        onClick={handleContinueFromPhone}
                        className="w-full p-3.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-left flex items-center gap-3 transition cursor-pointer"
                      >
                        <Download className="w-5 h-5 shrink-0" />
                        <div>
                          <div className="text-xs font-black">Continue from Phone</div>
                          <div className="text-[10px] text-sky-100/90">
                            Download your existing phone profile & data into this system.
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        disabled={isSettingUp}
                        onClick={() => setSetupMode('new')}
                        className="w-full p-3.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-white/10 text-white text-left flex items-center gap-3 transition cursor-pointer"
                      >
                        <UserPlus className="w-5 h-5 shrink-0 text-emerald-400" />
                        <div>
                          <div className="text-xs font-black">Create Another Profile</div>
                          <div className="text-[10px] text-zinc-300">
                            Start fresh{isMac ? ' with a new email & iCloud' : ' with a new email'}. Shopit & Polanco stay preserved.
                          </div>
                        </div>
                      </button>

                      {isSettingUp && (
                        <div className="flex items-center justify-center gap-2 text-xs text-sky-300 pt-1">
                          <Loader2 className="w-4 h-4 animate-spin" /> Syncing phone data...
                        </div>
                      )}
                    </div>
                  ) : (
                    <form onSubmit={handleCreateNewProfile} className="space-y-2.5">
                      <input
                        type="text"
                        placeholder="Full Name"
                        value={newProfileName}
                        onChange={(e) => setNewProfileName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                      />
                      <input
                        type="email"
                        placeholder="Email Address (e.g. name@gmail.com)"
                        value={newProfileEmail}
                        onChange={(e) => setNewProfileEmail(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                      />
                      {isMac && (
                        <div className="relative">
                          <Cloud className="w-3.5 h-3.5 text-sky-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            placeholder="New iCloud Email (iMac only)"
                            value={newProfileIcloud}
                            onChange={(e) => setNewProfileIcloud(e.target.value)}
                            className="w-full pl-8 pr-3 py-2 rounded-lg bg-black/50 border border-sky-400/40 text-xs text-white outline-none focus:border-sky-400"
                          />
                        </div>
                      )}
                      {!isMac && (
                        <p className="text-[9.5px] text-zinc-400">
                          iCloud is only available on iMac (macOS). Shopit & Polanco data will be kept.
                        </p>
                      )}
                      {setupError && <p className="text-[10px] text-rose-400 font-bold">{setupError}</p>}
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setSetupMode('choice')}
                          className="flex-1 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-white cursor-pointer"
                        >
                          Back
                        </button>
                        <button
                          type="submit"
                          disabled={isSettingUp}
                          className="flex-1 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-black text-black cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          {isSettingUp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Finish Setup'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            ) : isLocked ? (
              /* SYSTEM LOCK SCREEN */
              <div
                className="w-full h-full flex flex-col items-center justify-center gap-4 text-white backdrop-blur-md bg-black/45 p-6 z-40"
              >
                <div className="text-center">
                  <div className="text-5xl font-light tracking-tight">{clockStr}</div>
                  <div className="text-xs text-white/80 font-medium mt-1">{dateStr}</div>
                </div>
                <div className="text-sm font-bold">{system.profileName || `${phoneFirstName} ${phoneLastName}`}</div>

                <form onSubmit={handlePasswordUnlock} className="flex gap-2 w-56">
                  <input
                    type="password"
                    placeholder="Password"
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-black/55 border border-white/25 text-xs text-white outline-none focus:border-sky-400"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-white text-xs font-bold cursor-pointer"
                  >
                    Enter
                  </button>
                </form>
                {lockError && <p className="text-[10px] text-rose-300 font-bold">{lockError}</p>}

                {/* Biometrics on Lock Screen — ONLY if added AND activated in Settings */}
                <div className="flex items-center gap-3 pt-1">
                  {hasFaceIdHardware && localFaceId && (
                    <button
                      type="button"
                      onClick={handleFaceIdUnlock}
                      className="px-3 py-2 rounded-xl bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ScanFace className={`w-4 h-4 ${isScanningFace ? 'animate-pulse text-sky-300' : ''}`} />
                      {isScanningFace ? 'Scanning...' : 'Face ID'}
                    </button>
                  )}
                  {hasFingerprintHardware && localFingerprint && (
                    <button
                      type="button"
                      onClick={handleInstantFingerprintUnlock}
                      className="px-3 py-2 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      title="Instant fingerprint unlock"
                    >
                      <Fingerprint className="w-4 h-4 text-emerald-300" /> Touch to Unlock
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <>
                {/* macOS top menu bar */}
                {isMac && (
                  <div className="h-6 px-3 bg-black/35 backdrop-blur-md border-b border-white/10 flex items-center justify-between text-[10px] text-white font-semibold shrink-0 z-20">
                    <div className="flex items-center gap-3">
                      <span className="font-black"></span>
                      <span className="font-bold">
                        {activeWindowId ? ALL_DESKTOP_APPS.find((a) => a.id === activeWindowId)?.name : 'Finder'}
                      </span>
                      <button
                        type="button"
                        onClick={() => launchProgram('settings')}
                        className="text-white/80 hover:text-white cursor-pointer"
                      >
                        Settings
                      </button>
                    </div>
                    <div className="flex items-center gap-2.5 text-white/90">
                      <Wifi className={`w-3 h-3 ${wifiOn ? '' : 'opacity-30'}`} />
                      <Bluetooth className={`w-3 h-3 ${btOn ? '' : 'opacity-30'}`} />
                      <span>{dateStr} {clockStr}</span>
                    </div>
                  </div>
                )}

                {/* Desktop Surface — ALL apps shown simultaneously; maximized apps extend edge-to-edge to bezels including behind taskbar */}
                <div
                  className="flex-1 min-h-0 relative overflow-hidden p-3 pb-14"
                  onClick={() => {
                    setSelectedIconId(null);
                    setStartMenuOpen(false);
                  }}
                >
                  <div className="w-full h-full grid grid-cols-7 sm:grid-cols-9 gap-x-2 gap-y-2.5 content-start">
                    {availableApps.map((app) => {
                      const isSel = selectedIconId === app.id;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          data-desktop-app-id={app.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDesktopIconPress(app.id);
                          }}
                          className={`flex flex-col items-center justify-start gap-1 p-1.5 rounded-xl transition cursor-pointer ${
                            isSel ? 'bg-sky-500/35 ring-1 ring-sky-300/70' : 'hover:bg-white/10'
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-xl bg-gradient-to-br ${app.accent} flex items-center justify-center shadow-lg border border-white/20`}
                          >
                            {getDesktopAppIcon(app.id, 'w-4.5 h-4.5 text-white')}
                          </div>
                          <span className="text-[9.5px] font-semibold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] leading-tight text-center line-clamp-1 w-full">
                            {app.shortName || app.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* CPU Launch Speed Overlay */}
                  {launchingApp && (
                    <div className="absolute inset-0 bg-black/45 backdrop-blur-xs flex items-center justify-center z-30">
                      <div className="px-4 py-3 rounded-2xl bg-zinc-900/95 border border-white/15 flex items-center gap-3 shadow-2xl">
                        <Loader2 className="w-5 h-5 text-sky-400 animate-spin" />
                        <div>
                          <div className="text-xs font-bold text-white">Opening {launchingApp.name}...</div>
                          <div className="text-[9.5px] text-zinc-400">
                            {system.processor} · {getProcessorSpeedLabel(system.processor)}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Open Program Windows (kept mounted when minimized so payment modals stay active) */}
                  {openWindowIds.map((winId) => {
                    const isActiveWin = winId === activeWindowId;
                    return (
                      <div
                        key={winId}
                        className={`absolute z-20 flex flex-col bg-zinc-950 border border-white/20 shadow-2xl overflow-hidden ${
                          isMaximized
                            ? 'inset-0 rounded-none'
                            : 'inset-x-6 top-4 bottom-4 rounded-xl'
                        } ${isActiveWin ? '' : 'hidden pointer-events-none'}`}
                      >
                        {/* Window Titlebar */}
                        <div className="h-7 px-3 bg-zinc-900 border-b border-white/10 flex items-center justify-between shrink-0">
                          <div className="flex items-center gap-2 min-w-0">
                            {isMac && (
                              <div className="flex items-center gap-1.5 mr-1">
                                <button
                                  type="button"
                                  onClick={() => closeWindow(winId)}
                                  className="w-2.5 h-2.5 rounded-full bg-rose-500 hover:bg-rose-400 cursor-pointer"
                                  title="Close"
                                />
                                <button
                                  type="button"
                                  onClick={() => setActiveWindowId(null)}
                                  className="w-2.5 h-2.5 rounded-full bg-amber-400 hover:bg-amber-300 cursor-pointer"
                                  title="Minimize"
                                />
                                <button
                                  type="button"
                                  onClick={() => setIsMaximized((m) => !m)}
                                  className="w-2.5 h-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 cursor-pointer"
                                  title="Maximize"
                                />
                              </div>
                            )}
                            <span className="text-[10.5px] font-bold text-white truncate">
                              {ALL_DESKTOP_APPS.find((a) => a.id === winId)?.name || winId}
                            </span>
                          </div>

                          {!isMac && (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setActiveWindowId(null)}
                                className="p-1 rounded hover:bg-white/10 text-zinc-300 cursor-pointer"
                                title="Minimize"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setIsMaximized((m) => !m)}
                                className="p-1 rounded hover:bg-white/10 text-zinc-300 cursor-pointer"
                                title="Maximize"
                              >
                                <Square className="w-2.5 h-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => closeWindow(winId)}
                                className="p-1 rounded hover:bg-rose-600 text-zinc-300 hover:text-white cursor-pointer"
                                title="Close"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Inner transform wrapper traps fixed inset-0 payment modals cleanly inside the window above the dock */}
                        <div className="flex-1 min-h-0 overflow-hidden pb-14 bg-zinc-950 flex flex-col">
                          <div className="flex-1 min-h-0 w-full relative overflow-hidden [transform:translate3d(0,0,0)]">
                            {renderWindowBody(winId)}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Windows Start Menu */}
                  {!isMac && startMenuOpen && (
                    <div
                      className="absolute bottom-14 left-2 w-64 bg-zinc-900/95 backdrop-blur-xl border border-white/15 rounded-2xl p-3 shadow-2xl z-30 space-y-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="text-[10px] font-black text-zinc-300 px-1 flex items-center justify-between">
                        <span>{system.osName}</span>
                        <span className="text-zinc-500">{system.profileName || phoneFirstName}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1.5 max-h-48 overflow-y-auto">
                        {availableApps.map((app) => (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => launchProgram(app.id)}
                            className="p-1.5 rounded-lg hover:bg-white/10 flex flex-col items-center gap-1 cursor-pointer"
                          >
                            <div className={`w-7 h-7 rounded-lg bg-gradient-to-br ${app.accent} flex items-center justify-center`}>
                              {getDesktopAppIcon(app.id, 'w-3.5 h-3.5 text-white')}
                            </div>
                            <span className="text-[8px] text-white truncate w-full text-center">
                              {app.shortName || app.name}
                            </span>
                          </button>
                        ))}
                      </div>
                      <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => {
                            setStartMenuOpen(false);
                            setIsLocked(true);
                          }}
                          className="text-[10px] font-bold text-amber-300 flex items-center gap-1 cursor-pointer"
                        >
                          <Lock className="w-3 h-3" /> Lock
                        </button>
                        <button
                          type="button"
                          onClick={onExitToPhone}
                          className="text-[10px] font-bold text-emerald-300 flex items-center gap-1 cursor-pointer"
                        >
                          <Power className="w-3 h-3" /> Switch to Phone
                        </button>
                      </div>
                    </div>
                  )}
                  {/* Persistent Bottom Taskbar / Dock — sits cleanly inside/over the open full-screen app */}
                  <div className={`absolute bottom-0 inset-x-0 flex items-center gap-1.5 z-30 ${taskbarClass}`}>
                    {!isMac && (
                      <button
                        type="button"
                        onClick={() => setStartMenuOpen((v) => !v)}
                        className="w-7 h-7 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 border border-sky-400/40 flex items-center justify-center cursor-pointer shrink-0"
                        title="Start Menu"
                      >
                        <LayoutGrid className="w-3.5 h-3.5 text-sky-300" />
                      </button>
                    )}

                    <div className={`flex items-center gap-1 ${isMac ? '' : system.osName === 'Windows 11' ? 'justify-center' : 'flex-1'}`}>
                      {taskbarApps.map((appId) => {
                        if (!hasCapture && (appId === 'screenshot' || appId === 'screenrecord')) return null;
                        const app = ALL_DESKTOP_APPS.find((a) => a.id === appId);
                        if (!app) return null;
                        const isOpen = openWindowIds.includes(appId);
                        const isCurrent = activeWindowId === appId;
                        const isRecActive = appId === 'screenrecord' && isRecording;
                        return (
                          <button
                            key={appId}
                            type="button"
                            onClick={() => launchProgram(appId)}
                            title={isRecActive ? `Stop Recording (${recordSeconds}s)` : app.name}
                            className={`relative w-8 h-8 rounded-lg flex items-center justify-center transition cursor-pointer ${
                              isRecActive
                                ? 'bg-rose-600/40 ring-1 ring-rose-400 animate-pulse'
                                : isCurrent
                                  ? 'bg-white/25 ring-1 ring-white/50 scale-105'
                                  : 'hover:bg-white/15'
                            }`}
                          >
                            <div className={`w-6 h-6 rounded-md bg-gradient-to-br ${app.accent} flex items-center justify-center`}>
                              {getDesktopAppIcon(app.id, 'w-3.5 h-3.5 text-white')}
                            </div>
                            {isOpen && (
                              <span
                                className={`absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-0.5 rounded-full ${
                                  isCurrent ? 'w-3 bg-sky-400' : 'w-1.5 bg-white/70'
                                }`}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {!isMac && (
                      <div className="flex items-center gap-2 text-[9.5px] text-white/90 pl-2 shrink-0">
                        <Wifi className={`w-3 h-3 ${wifiOn ? '' : 'opacity-30'}`} />
                        <Volume2 className="w-3 h-3" />
                        <div className="text-right leading-tight">
                          <div className="font-bold">{clockStr}</div>
                          <div className="text-[8px] text-white/60">{dateStr}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Virtual Mouse Cursor Overlay — always visible & smoothly glides with trackpad */}
          <div
            data-capture-ignore="true"
            className="pointer-events-none absolute z-50"
            style={{
              left: `${cursorPos.x}%`,
              top: `${cursorPos.y}%`,
              transform: 'translate(-2px, -2px)',
              transition: isTrackpadMoving ? 'left 24ms linear, top 24ms linear' : 'left 45ms ease-out, top 45ms ease-out',
            }}
          >
            <MousePointer2 className="w-4 h-4 text-white fill-zinc-950 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]" />
          </div>
        </div>

          </div>
        </div>
      </div>

      {/* Realistic Dual-Hinge Barrel connecting lid directly to base deck */}
      <div
        className="w-[774px] max-w-[99%] h-2.5 flex items-center justify-between px-12 rounded-b-sm shadow-inner -mt-[1px] z-10"
        style={{ background: isClassicBezel ? '#141518' : 'linear-gradient(180deg, #090a0d 0%, #1f2228 100%)' }}
      >
        <div className="w-16 h-1.5 rounded-full bg-black/70 border border-white/10" />
        <div className="w-16 h-1.5 rounded-full bg-black/70 border border-white/10" />
      </div>

      {/* Angled Trapezoidal Clamshell Keyboard + Trackpad Deck (matches reference images) */}
      <div
        id="laptop_trackpad_deck"
        className="w-full max-w-[780px] relative -mt-[3px]"
        style={{ perspective: '560px' }}
      >
        <div
          className={`w-full pt-3 pb-3 px-6 sm:px-9 rounded-b-[14px] rounded-t-[2px] border-t border-x ${colorMeta.frameBorder} shadow-[0_22px_40px_rgba(0,0,0,0.72)] flex flex-col gap-2.5 origin-top`}
          style={{
            background: colorMeta.frameBg,
            transform: 'rotateX(26deg)',
          }}
        >
          {/* Classic speaker grille / vent strip on older Win 7-9 laptops */}
          {isClassicBezel && (
            <div className="w-full h-1.5 rounded-full bg-black/45 border-y border-white/10 opacity-70" />
          )}

          {/* Keyboard well with side palmrest margins */}
          <div className="w-full flex items-stretch gap-3">
            {/* Subtle left speaker grille dot bar on modern laptops */}
            {!isClassicBezel && (
              <div className="hidden sm:flex w-4 rounded bg-black/15 border border-black/10 opacity-50" />
            )}

            <div className="flex-1 bg-black/30 rounded-md p-1.5 border border-black/30 shadow-inner flex flex-col gap-[3px]">
              {keyboardRows.map((row, rIdx) => (
                <div key={`krow_${rIdx}`} className="flex items-center gap-[3px] w-full">
                  {row.map((key, kIdx) => (
                    <div
                      key={`k_${rIdx}_${kIdx}`}
                      className={`${key.w} ${rIdx === 0 ? 'h-2.5 text-[5px]' : 'h-4 text-[6.5px]'} rounded-[2.5px] border shadow-[0_1px_0_rgba(0,0,0,0.55)] flex items-center justify-center font-bold select-none ${deckKeyBg}`}
                    >
                      {key.label}
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {!isClassicBezel && (
              <div className="hidden sm:flex w-4 rounded bg-black/15 border border-black/10 opacity-50" />
            )}
          </div>

          {/* Centered Integrated Glass Trackpad (drag to move cursor; click bottom left/right for clicks) */}
          <div className="w-full flex justify-center items-center relative">
            <div
              onPointerDown={handleTrackpadPointerDown}
              onPointerMove={handleTrackpadPointerMove}
              onPointerUp={handleTrackpadPointerUp}
              onDoubleClick={() => fireVirtualClickAtCursor(false, true)}
              className={`relative rounded-lg border shadow-inner touch-none flex flex-col justify-end overflow-hidden transition cursor-crosshair ${trackpadSurface} ${
                isClassicBezel ? 'w-[34%] h-[68px]' : 'w-[42%] h-[82px]'
              }`}
              title="Drag to move • Double-tap to open • Double-tap & hold to scroll"
            >
              {/* Subtle status hint on trackpad */}
              {(isTrackpadScrolling || isMouseOnly) && (
                <div className="flex-1 flex items-center justify-center text-[8px] font-bold uppercase tracking-wider opacity-65 pointer-events-none">
                  {isTrackpadScrolling ? 'Scrolling...' : 'Trackpad Active'}
                </div>
              )}

              {/* Bottom integrated Left / Right click zones (seamless on modern, divided on classic) */}
              <div
                className={`w-full h-6 flex ${
                  isClassicBezel ? 'border-t border-black/35 bg-black/20' : 'border-t border-black/10'
                }`}
              >
                <button
                  type="button"
                  id="laptop_left_click_btn"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => fireVirtualClickAtCursor(false, true, true)}
                  className={`flex-1 h-full hover:bg-white/15 active:bg-sky-500/40 text-[7px] font-bold uppercase tracking-wider cursor-pointer ${
                    isLightBody ? 'text-zinc-800/70' : 'text-white/55'
                  } ${isClassicBezel ? 'border-r border-black/35' : 'border-r border-black/10'}`}
                >
                  Left
                </button>
                <button
                  type="button"
                  id="laptop_right_click_btn"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => fireVirtualClickAtCursor(true)}
                  className={`flex-1 h-full hover:bg-white/15 active:bg-indigo-500/40 text-[7px] font-bold uppercase tracking-wider cursor-pointer ${
                    isLightBody ? 'text-zinc-800/70' : 'text-white/55'
                  }`}
                >
                  Right
                </button>
              </div>
            </div>
          </div>
          {/* Metallic Front Lip Edge with center thumb-lift notch */}
          <div
            className={`-mx-6 sm:-mx-9 -mb-3 mt-0.5 h-3.5 rounded-b-[14px] border-t border-black/25 flex items-start justify-center shadow-[0_14px_26px_rgba(0,0,0,0.8)] ${
              isLightBody
                ? 'bg-gradient-to-b from-zinc-300 via-zinc-400 to-zinc-600'
                : 'bg-gradient-to-b from-zinc-700 via-zinc-800 to-black'
            }`}
          >
            <div className="w-20 h-1.5 rounded-b-full bg-black/45 border-b border-white/10" />
          </div>
        </div>
      </div>

      {/* Subtle grounding desk shadow */}
      <div className="w-[82%] h-3 rounded-full bg-black/55 blur-md mt-2 pointer-events-none" />
    </div>
  );
};
