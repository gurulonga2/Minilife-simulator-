import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Layers, X as XIcon, Columns2 } from 'lucide-react';
import { AppConfig, Note, Reminder, CalendarEvent, MailMessage, ChatThread, Song, AppStoreItem } from './types';
import { INITIAL_APPS, DOCK_APPS, INITIAL_NOTES, INITIAL_REMINDERS, INITIAL_EVENTS, INITIAL_MAILS, INITIAL_CHATS, INITIAL_SONGS, INITIAL_STORE_ITEMS } from './data';
import { DeviceFrame } from './components/DeviceFrame';
import { HomeScreen } from './components/HomeScreen';
import { AppScreens } from './components/AppScreens';
import { getHeavyItem, setHeavyItem, parseTimestamp, requestPersistentStorage } from './lib/db';
import { compactMailsForStorage } from './lib/storageGuard';
import { DEFAULT_WALLPAPER, getWallpapersForDevice, pickNewDistinctWallpaper } from './lib/wallpaper';
import { ensureSystemNotificationsInitialized, pushSystemNotification } from './lib/notifications';
import { ensureSimulatedTimeOffsetInitialized, addSimulatedTimeOffset, getSimulatedTime, SIMULATED_TIME_OFFSET_EVENT } from './lib/time';
import { startOsBackgroundScheduler } from './lib/scheduler';
import {
  ActivateNewDeviceHardwareConfig,
  ICLOUD_UPDATED_EVENT,
  ICloudAccountProfile,
  completeICloudSetupAndActivate,
  deleteICloudAccount,
  ensureBaseDeviceSeededInStorage,
  ensureInitialICloudAccount,
  executeSelectiveDeviceReset,
  getActiveICloudAccountId,
  isUsableStorageDevice,
  sanitizeMailsForDevice,
  switchToActivatedStorageDevice,
  switchToICloudAccount,
  withAlwaysKeptAppIds,
} from './lib/icloudSystem';
import {
  DEFAULT_ANDROID_BATTERY_MAH,
  DEFAULT_ANDROID_CAMERA_TYPE,
  DEFAULT_ANDROID_INTERFACE_TYPE,
  DEFAULT_ANDROID_PHONE_NAME,
  FOLD_MULTITASK_EVENT,
  formatDeviceModelLabel,
  isGoogleAccountDevice,
  readAndroidPhoneName,
  readDeviceModel,
  setAndroidBatteryMah,
  setAndroidCameraType,
  setAndroidHasSideFingerprint,
  setAndroidInterfaceType,
  setAndroidPhoneName,
  setDeviceModel,
  setDeviceStorage,
  setPhoneChassisColor,
  useHardwareState,
} from './lib/hardware';
import { OPEN_FILE_VIEWER_EVENT, clearActiveViewedFile } from './lib/filesSession';
import { formatChassisColorLabel } from './lib/shopitDb';
import { IPhoneSetupOverlay, IPhoneSetupOverlayMode } from './components/IPhoneSetupOverlay';
import { LaptopFrame } from './components/LaptopFrame';
import { useComputerSystemState, setActiveSystemSpec } from './lib/computerSystem';
import { LifeAuthGate } from './components/LifeAuthGate';
import {
  LIFE_AUTH_GATE_OPEN_EVENT,
  LIFE_PROFILE_SYNC_EVENT,
  LIFE_PROFILE_UPDATED_EVENT,
  getActiveLifeEmail,
  loadProfileAvatar,
  readActiveLifeProfile,
  scheduleSyncProfileToFirebase,
  startWalletCloudAutoSync,
} from './lib/lifeProfile';
import {
  testFirestoreConnection,
  subscribeToPolancoCarsLive,
  subscribeToShopitProductsLive,
} from './lib/adminPortal';
import {
  KASH_PROFILE_EVENT,
  getStoredKashUsername,
  subscribeToIncomingKashEmails,
} from './lib/kash';

export default function App() {
  const [activeApp, setActiveApp] = useState<string | null>(null);
  const [pendingPayment, setPendingPayment] = useState<any | null>(null);
  const [wallpaper, setWallpaper] = useState(() => {
    return localStorage.getItem('systemWallpaper') || localStorage.getItem('ios_wallpaper') || DEFAULT_WALLPAPER;
  });
  const wallpaperRef = useRef(wallpaper);
  useEffect(() => {
    wallpaperRef.current = wallpaper;
  }, [wallpaper]);
  
  // Profile information states
  const [firstName, setFirstName] = useState(() => localStorage.getItem('ios_firstName') || 'Edward');
  const [lastName, setLastName] = useState(() => localStorage.getItem('ios_lastName') || 'Azubuike');

  // Detached Global System Time synchronized strictly with getSimulatedTime()
  const [systemTime, setSystemTime] = useState<Date>(() => new Date(getSimulatedTime()));
  const systemTimeRef = useRef<Date>(systemTime);
  useEffect(() => {
    systemTimeRef.current = systemTime;
  }, [systemTime]);

  const evaluatePresidentEvictionRef = useRef<() => Promise<void>>(async () => {});

  const [setupOverlayMode, setSetupOverlayMode] = useState<IPhoneSetupOverlayMode | null>(null);
  const [osSessionVersion, setOsSessionVersion] = useState(0);
  const [lifeAuthGateState, setLifeAuthGateState] = useState<{
    open: boolean;
    mode: 'login' | 'register';
    allowCancel: boolean;
  }>(() => ({
    open: !getActiveLifeEmail() || !readActiveLifeProfile(),
    mode: 'register',
    allowCancel: false,
  }));

  // App data states (for in-memory persistence of creations)
  const [notes, setNotes] = useState<Note[]>(() => {
    const saved = localStorage.getItem('ios_notes');
    return saved ? JSON.parse(saved) : INITIAL_NOTES;
  });
  const [reminders, setReminders] = useState<Reminder[]>(() => {
    const saved = localStorage.getItem('ios_reminders');
    return saved ? JSON.parse(saved) : INITIAL_REMINDERS;
  });
  const [events, setEvents] = useState<CalendarEvent[]>(() => {
    try {
      const saved = localStorage.getItem('ios_events');
      return saved ? JSON.parse(saved) : INITIAL_EVENTS;
    } catch {
      return INITIAL_EVENTS;
    }
  });
  const [mails, setMails] = useState<MailMessage[]>(() => {
    const saved = localStorage.getItem('ios_mails');
    let loaded: MailMessage[] = saved ? JSON.parse(saved) : INITIAL_MAILS;
    const seenIds = new Set<string>();
    const deduped = loaded.map((m, idx) => {
      let id = m.id || `mail_init_${idx}`;
      if (seenIds.has(id)) {
        id = `${id}_dup_${idx}_${Math.random().toString(36).substring(2, 7)}`;
      }
      seenIds.add(id);
      return { ...m, id };
    });
    const isAndroidNow = readDeviceModel() === 'android';
    const { mails: sanitized } = sanitizeMailsForDevice(deduped, isAndroidNow, {
      phoneLabel: isAndroidNow ? readAndroidPhoneName() : undefined,
    });
    return sanitized;
  });

  useEffect(() => {
    try {
      localStorage.setItem('ios_mails', JSON.stringify(mails));
    } catch {
      try {
        localStorage.setItem('ios_mails', JSON.stringify(compactMailsForStorage(mails)));
      } catch {
        // Backed up in IndexedDB below
      }
    }
    void setHeavyItem('ios_mails', mails).catch(() => {});
  }, [mails]);

  useEffect(() => {
    const handleSendMail = (e: Event) => {
      const customEvent = e as CustomEvent<{ 
        sender: string; 
        senderEmail?: string;
        senderPhoto?: string;
        toName?: string;
        toEmail?: string;
        subject: string; 
        preview: string; 
        body: string;
        htmlBody?: string;
        attachment?: any;
        isSent?: boolean;
        thread?: any[];
      }>;
      if (!customEvent.detail) return;
      const { sender, senderEmail, senderPhoto, toName, toEmail, subject, preview, body, htmlBody, attachment, isSent, thread } = customEvent.detail;
      const uniqueId = 'mail_dyn_' + Date.now() + '_' + Math.random().toString(36).substring(2, 9);
      const nowFormatted = new Date(getSimulatedTime()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const newMail: MailMessage = {
        id: uniqueId,
        sender,
        senderEmail,
        senderPhoto,
        toName,
        toEmail,
        subject,
        preview,
        body,
        htmlBody,
        attachment,
        time: nowFormatted,
        read: false,
        isSent,
        thread: thread || []
      };
      setMails(prev => [newMail, ...prev]);
      triggerNotification("Gmail", `${sender}: ${subject}`);
    };

    window.addEventListener('send_virtual_mail', handleSendMail);
    return () => window.removeEventListener('send_virtual_mail', handleSendMail);
  }, []);

  useEffect(() => {
    requestPersistentStorage();
    ensureInitialICloudAccount();
    ensureSystemNotificationsInitialized();
    ensureSimulatedTimeOffsetInitialized();
    (window as any).getSimulatedTime = getSimulatedTime;

    const stopScheduler = startOsBackgroundScheduler({
      onEvictionCheck: () => evaluatePresidentEvictionRef.current(),
    });

    void testFirestoreConnection();
    const unsubPolancoLive = subscribeToPolancoCarsLive();
    const unsubShopitLive = subscribeToShopitProductsLive();
    const stopWalletSync = startWalletCloudAutoSync();

    let unsubKashEmails: (() => void) | null = null;
    let activeKashEmailUser = '';
    const syncKashEmailSub = () => {
      const nextUser = getStoredKashUsername() || '';
      if (nextUser === activeKashEmailUser) return;
      if (unsubKashEmails) {
        unsubKashEmails();
        unsubKashEmails = null;
      }
      activeKashEmailUser = nextUser;
      if (nextUser) {
        unsubKashEmails = subscribeToIncomingKashEmails(nextUser);
      }
    };
    syncKashEmailSub();
    window.addEventListener(KASH_PROFILE_EVENT, syncKashEmailSub);

    return () => {
      stopScheduler();
      stopWalletSync();
      unsubPolancoLive();
      unsubShopitLive();
      window.removeEventListener(KASH_PROFILE_EVENT, syncKashEmailSub);
      if (unsubKashEmails) unsubKashEmails();
    };
  }, []);

  // Global Notification Block (drops dynamically from the Dynamic Island)
  const [globalNotification, setGlobalNotification] = useState<{ title: string; body: string } | null>(null);

  // App Switchers (Global open apps sessions array)
  const [openApps, setOpenApps] = useState<string[]>([]);
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);

  // Samsung Z Fold 8 Dual-Screen Multitasking State
  const { isSamsungZFold8, foldUnfolded } = useHardwareState();
  // Active Computer / Laptop System State
  const {
    activeSystem,
    isSystemActive,
    taskbarApps: systemTaskbarApps,
    systemWallpaper: activeSystemWallpaper,
    faceIdEnabled: systemFaceIdEnabled,
    fingerprintEnabled: systemFingerprintEnabled,
  } = useComputerSystemState();
  const [multitask, setMultitask] = useState<{ left: string | null; right: string | null }>({
    left: null,
    right: null,
  });
  const isMultitaskActive = isSamsungZFold8 && foldUnfolded && (multitask.left !== null || multitask.right !== null);

  useEffect(() => {
    const handleMultitask = (e: Event) => {
      const ce = e as CustomEvent<{ leftApp: string | null; rightApp: string | null }>;
      const left = ce.detail?.leftApp ?? null;
      const right = ce.detail?.rightApp ?? null;
      setMultitask({ left, right });
      if (left || right) {
        setIsSwitcherOpen(false);
        setActiveApp(left || right);
        setOpenApps(prev => {
          const next = [...prev];
          if (left && !next.includes(left)) next.push(left);
          if (right && !next.includes(right)) next.push(right);
          return next;
        });
      }
    };
    const handleOpenFileViewer = () => {
      setIsSwitcherOpen(false);
      setOpenApps(prev => (prev.includes('files') ? prev : [...prev, 'files']));
      setActiveApp('files');
      if (isMultitaskActive) {
        setMultitask(prev => ({ left: 'files', right: prev.right }));
      }
    };
    window.addEventListener(FOLD_MULTITASK_EVENT, handleMultitask);
    window.addEventListener(OPEN_FILE_VIEWER_EVENT, handleOpenFileViewer);
    return () => {
      window.removeEventListener(FOLD_MULTITASK_EVENT, handleMultitask);
      window.removeEventListener(OPEN_FILE_VIEWER_EVENT, handleOpenFileViewer);
    };
  }, [isMultitaskActive]);

  // Automatically exit multitask when folded
  useEffect(() => {
    if (!isSamsungZFold8 || !foldUnfolded) {
      setMultitask({ left: null, right: null });
    }
  }, [isSamsungZFold8, foldUnfolded]);

  const [chats, setChats] = useState<ChatThread[]>(INITIAL_CHATS);
  
  // Media states
  const [songs, setSongs] = useState<Song[]>(() => {
    const saved = localStorage.getItem('ios_songs');
    return saved ? JSON.parse(saved) : INITIAL_SONGS;
  });
  const [activeSong, setActiveSong] = useState<Song | null>(() => {
    return songs[0] || INITIAL_SONGS[0];
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSeconds, setPlaybackSeconds] = useState(12);

  // Home Screen Layout Pages (persisted reordering)
  const [homePages, setHomePages] = useState<(string | null)[][]>(() => {
    const saved = localStorage.getItem('ios_home_pages');
    let loaded: (string | null)[][] | null = null;
    if (saved) {
      try {
        loaded = JSON.parse(saved);
      } catch (e) {}
    }
    const defaultPages = [
      ['facetime', 'calendar', 'photos', 'camera', 'mail', 'notes', 'reminders', 'clock'],
      ['appletv', 'podcasts', 'appstore', 'maps', 'wallet', 'settings', 'monipay', 'polynational', 'vpn', 'ferizon', 'cardcosmic', 'calculator', 'shopit', 'storage'],
      ['lifestyle', 'btcgo', 'gobet', 'whatsapp', 'polanco', 'garage', 'netflix', 'facebook', 'metabusiness', 'files', 'profile', 'foodora', 'refrigerator', 'kash', 'havenstone', 'jobs']
    ];
    const initialRaw = (loaded && Array.isArray(loaded) ? loaded : defaultPages).map(page =>
      page ? page.filter((app: string | null) => app !== 'skills' && app !== 'health' && app !== 'shopwithscrip' && app !== 'x') : []
    );
    
    // Ensure all mandatory apps exist somewhere across pages
    const requiredApps = ['shopit', 'storage', 'vpn', 'ferizon', 'cardcosmic', 'lifestyle', 'btcgo', 'gobet', 'whatsapp', 'polanco', 'garage', 'netflix', 'facebook', 'metabusiness', 'files', 'profile', 'foodora', 'refrigerator', 'kash', 'havenstone', 'jobs'];
    
    const normalized = initialRaw.map(page => {
      const padded = [...page];
      while (padded.length < 16) {
        padded.push(null);
      }
      return padded.slice(0, 16);
    });

    requiredApps.forEach(reqApp => {
      const hasApp = normalized.some(page => page.includes(reqApp));
      if (!hasApp) {
        let placed = false;
        for (let pIdx = 0; pIdx < normalized.length; pIdx++) {
          const nullIdx = normalized[pIdx].indexOf(null);
          if (nullIdx !== -1) {
            normalized[pIdx][nullIdx] = reqApp;
            placed = true;
            break;
          }
        }
        if (!placed) {
          const newPage = Array(16).fill(null);
          newPage[0] = reqApp;
          normalized.push(newPage);
        }
      }
    });

    return normalized;
  });

  // App Store extra installed apps state
  const [storeItems, setStoreItems] = useState<AppStoreItem[]>(() => {
    const saved = localStorage.getItem('ios_store_items');
    return saved ? JSON.parse(saved) : INITIAL_STORE_ITEMS;
  });

  // Telemetry logs
  const [logs, setLogs] = useState<string[]>([
    'System initialization successful.',
    'A19 Bionic graphics pipeline: online.',
    'Ready for user haptic interaction.'
  ]);

  const addLog = (message: string) => {
    const time = systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs(prev => [`[${time}] ${message}`, ...prev.slice(0, 5)]);
  };

  // Sync state changes to localstorage
  useEffect(() => {
    localStorage.setItem('ios_firstName', firstName);
  }, [firstName]);

  useEffect(() => {
    localStorage.setItem('ios_lastName', lastName);
  }, [lastName]);

  useEffect(() => {
    // Hydrate wallpaper from IndexedDB if it was previously offloaded due to localStorage quota
    if (wallpaper === DEFAULT_WALLPAPER) {
      void getHeavyItem<string>('systemWallpaper').then((savedWp) => {
        if (savedWp && typeof savedWp === 'string' && savedWp.length > 0) {
          setWallpaper(savedWp);
        }
      });
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem('systemWallpaper', wallpaper);
      // Avoid duplicating large base64 data URLs across two localStorage keys
      if (wallpaper.startsWith('data:') && wallpaper.length > 10_000) {
        localStorage.removeItem('ios_wallpaper');
        void setHeavyItem('systemWallpaper', wallpaper).catch(() => {});
      } else {
        localStorage.setItem('ios_wallpaper', wallpaper);
      }
    } catch (err) {
      console.warn('Unable to store wallpaper in localStorage; backing up in IndexedDB:', err);
      void setHeavyItem('systemWallpaper', wallpaper).catch(() => {});
    }
  }, [wallpaper]);

  useEffect(() => {
    localStorage.setItem('ios_system_time', systemTime.toISOString());
  }, [systemTime]);

  useEffect(() => {
    localStorage.setItem('ios_notes', JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem('ios_reminders', JSON.stringify(reminders));
  }, [reminders]);

  useEffect(() => {
    localStorage.setItem('ios_events', JSON.stringify(events));
  }, [events]);

  useEffect(() => {
    localStorage.setItem('ios_songs', JSON.stringify(songs));
  }, [songs]);

  useEffect(() => {
    localStorage.setItem('ios_home_pages', JSON.stringify(homePages));
  }, [homePages]);

  useEffect(() => {
    localStorage.setItem('ios_store_items', JSON.stringify(storeItems));
  }, [storeItems]);

  // Tick the central system time strictly from getSimulatedTime() (Date.now() + simulatedTimeOffset)
  useEffect(() => {
    const syncClockFromSimulatedTime = () => {
      setSystemTime(new Date(getSimulatedTime()));
    };
    syncClockFromSimulatedTime();
    const clockTimer = setInterval(syncClockFromSimulatedTime, 1000);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, syncClockFromSimulatedTime);
    return () => {
      clearInterval(clockTimer);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, syncClockFromSimulatedTime);
    };
  }, []);

  // Sync newly installed store apps into home pages
  useEffect(() => {
    const installedIds = storeItems.filter(item => item.isInstalled).map(item => item.id);
    let updated = false;
    const newPages = homePages.map(page => [...page]);
    
    installedIds.forEach(id => {
      const found = homePages.some(page => page.includes(id));
      if (!found) {
        let placed = false;
        for (let pIdx = 0; pIdx < newPages.length; pIdx++) {
          const emptyIdx = newPages[pIdx].indexOf(null);
          if (emptyIdx !== -1) {
            newPages[pIdx][emptyIdx] = id;
            placed = true;
            break;
          }
        }
        if (!placed) {
          const newPage = Array(16).fill(null);
          newPage[0] = id;
          newPages.push(newPage);
        }
        updated = true;
      }
    });
    
    if (updated) {
      setHomePages(newPages);
    }
  }, [storeItems]);


  const triggerNotification = (title: string, body: string) => {
    setGlobalNotification({ title, body });
    addLog(`Notification: ${title} - ${body}`);
    const formattedTs = systemTimeRef.current.toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit'
    });
    pushSystemNotification({
      title,
      messagePreview: body,
      timestamp: formattedTs
    });
    window.dispatchEvent(new CustomEvent('app_trigger_custom_notification', {
      detail: { title, body, alreadyPersisted: true }
    }));
  };

  // ROOT-LEVEL GLOBAL EVICTION ENGINE & 60-SECOND HEARTBEAT INTERVAL
  const evaluatePresidentEviction = async () => {
    try {
      const nowMs = systemTime.getTime();

      // Fetch global jobs from IndexedDB or localStorage
      const dbJobs = (await getHeavyItem<any[]>('globalJobs')) ??
                     (await getHeavyItem<any[]>('lifestyle_jobs'));
      const localJobsStr = localStorage.getItem('lifestyle_jobs');
      let jobs: any[] = dbJobs;
      if ((!jobs || !Array.isArray(jobs) || jobs.length === 0) && localJobsStr) {
        try { jobs = JSON.parse(localJobsStr); } catch (e) {}
      }

      if (!jobs || !Array.isArray(jobs) || jobs.length === 0) return;

      let termExpired = false;
      let userWasEvicted = false;

      const updatedJobs = jobs.map((j: any) => {
        const isPres = j.isPresident || j.id === 'job_high_5' || (j.title && j.title.toLowerCase().includes('president'));
        const expiresMs = parseTimestamp(j.termExpiresAt);

        if (isPres && j.isOccupied === true && expiresMs !== null && nowMs >= expiresMs) {
          termExpired = true;
          if (j.occupiedBy === 'user_me') {
            userWasEvicted = true;
          }
          return {
            ...j,
            isOccupied: false,
            occupiedBy: null as any,
            termExpiresAt: null as any
          };
        }
        return j;
      });

      if (termExpired) {
        console.log("[Global Heartbeat] Presidential 1-year term limit reached! Evicting president from office...");

        // Update IndexedDB & LocalStorage
        await setHeavyItem('globalJobs', updatedJobs);
        await setHeavyItem('lifestyle_jobs', updatedJobs);
        localStorage.setItem('lifestyle_jobs', JSON.stringify(updatedJobs));

        // Update applications registry by PURGING all president application records
        const dbApps = (await getHeavyItem<any[]>('jobApplications')) ??
                       (await getHeavyItem<any[]>('lifestyle_job_applications'));
        if (dbApps && Array.isArray(dbApps)) {
          const updatedApps = dbApps.filter((a: any) => {
            const isPresApp = a.jobId === 'job_high_5' || a.jobId === 'president' || (a.jobTitle && a.jobTitle.toLowerCase().includes('president'));
            return !isPresApp;
          });
          await setHeavyItem('jobApplications', updatedApps);
          await setHeavyItem('lifestyle_job_applications', updatedApps);
        }

        // Clear user role flags if user was president or if flag is present
        const isUserPres = userWasEvicted || localStorage.getItem('is_mr_president') === 'true';
        if (isUserPres) {
          localStorage.setItem('is_mr_president', 'false');
          localStorage.removeItem('is_mr_president');
          const userJobTitle = localStorage.getItem('user_job_title');
          if (userJobTitle && userJobTitle.toLowerCase().includes('president')) {
            localStorage.removeItem('user_job_title');
          }

          triggerNotification("TERM EXPIRED 🏛️", "Your 1-year term as President has reached its end. Title and office relinquished.");
          addLog("Global Heartbeat: User's 1-year Presidential term expired. Role automatically relinquished.");

          // Send simulated official notification email
          const mailObj = {
            id: 'mail_pres_exp_' + Date.now(),
            sender: 'Electoral Board',
            senderEmail: 'elections@lifestylemarket.com',
            senderPhoto: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=100',
            toName: `${firstName} ${lastName}`,
            toEmail: 'user@lifestylemarket.com',
            subject: 'Official Notice: Presidential Term Relinquished',
            preview: 'Your 1-year term as President of the State/Public has officially concluded...',
            body: `Dear ${firstName} ${lastName},\n\nYour 1-year constitutional term as President of the State/Public has officially concluded as of today.\n\nPursuant to constitutional mandate, your executive office has been relinquished and restored to a vacant status for upcoming election cycles.\n\nThank you for your leadership and service.\n\nBest regards,\nState Electoral Commission`,
            time: systemTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            read: false
          };

          window.dispatchEvent(new CustomEvent('send_virtual_mail', { detail: mailObj }));
        }

        // Broadcast global update events to active components
        window.dispatchEvent(new CustomEvent('president_evicted', { detail: { nowMs } }));
        window.dispatchEvent(new Event('lifestyle_jobs_updated'));
      }
    } catch (err) {
      console.error("Error in evaluatePresidentEviction:", err);
    }
  };

  evaluatePresidentEvictionRef.current = evaluatePresidentEviction;

  const handleClearNotification = () => {
    setGlobalNotification(null);
  };

  const handleChangeTime = (unit: 'minute' | 'hour' | 'day' | 'week' | 'month', delta: number) => {
    const prev = systemTimeRef.current;
    const newD = new Date(prev.getTime());
    if (unit === 'minute') newD.setMinutes(newD.getMinutes() + delta);
    if (unit === 'hour') newD.setHours(newD.getHours() + delta);
    if (unit === 'day') newD.setDate(newD.getDate() + delta);
    if (unit === 'week') newD.setDate(newD.getDate() + delta * 7);
    if (unit === 'month') newD.setMonth(newD.getMonth() + delta);

    const deltaMs = newD.getTime() - prev.getTime();
    addSimulatedTimeOffset(deltaMs);

    systemTimeRef.current = newD;
    setSystemTime(newD);
    addLog(`Time Override: Adjusted 1 ${unit} (${delta > 0 ? '+' : '-'}).`);
  };

  // Music progress timer simulation
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlaying && activeSong) {
      timer = setInterval(() => {
        setPlaybackSeconds(sec => {
          if (sec >= activeSong.duration) {
            // Loop or skip to next song
            const nextIndex = (songs.findIndex(s => s.id === activeSong.id) + 1) % songs.length;
            const nextSongToPlay = songs[nextIndex] || songs[0];
            setActiveSong(nextSongToPlay);
            addLog(`Now playing: ${nextSongToPlay.title}`);
            return 0;
          }
          return sec + 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isPlaying, activeSong, songs]);

  // Handle opening / switching apps
  const openApp = (appId: string | null) => {
    if (appId !== 'files') {
      clearActiveViewedFile();
    }
    if (appId) {
      setOpenApps(prev => (prev.includes(appId) ? prev : [...prev, appId]));
      const rawName = [...INITIAL_APPS, ...DOCK_APPS, { id: 'calculator', name: 'Calculator' }, { id: 'files', name: 'Files' }].find(a => a.id === appId)?.name || appId;
      const appName = appId === 'appstore' && isGoogleAccountDevice(readDeviceModel()) ? 'Play Store' : rawName;
      addLog(`Launched: ${appName}`);
    }
    setActiveApp(appId);
  };

  const handleAppClick = (appId: string) => {
    openApp(appId);
    setIsSwitcherOpen(false);
  };

  const handleHomeClick = () => {
    if (isSwitcherOpen) {
      setIsSwitcherOpen(false);
      return;
    }
    if (isMultitaskActive) {
      setMultitask({ left: null, right: null });
      clearActiveViewedFile();
      setActiveApp(null);
      return;
    }
    if (activeApp === 'files') {
      clearActiveViewedFile();
    }
    if (activeApp) {
      const rawName = [...INITIAL_APPS, ...DOCK_APPS, { id: 'files', name: 'Files' }].find(a => a.id === activeApp)?.name || activeApp;
      const appName = activeApp === 'appstore' && isGoogleAccountDevice(readDeviceModel()) ? 'Play Store' : rawName;
      addLog(`Suspended session: ${appName}`);
    }
    setActiveApp(null);
  };

  const reloadOsStateFromStorage = () => {
    setOpenApps([]);
    setActiveApp(null);
    setIsSwitcherOpen(false);
    setPendingPayment(null);

    const safeReadJson = <T,>(key: string, fallback: T): T => {
      try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : fallback;
      } catch {
        return fallback;
      }
    };

    setFirstName(localStorage.getItem('ios_firstName') || 'Edward');
    setLastName(localStorage.getItem('ios_lastName') || 'Azubuike');
    const savedLsWp =
      localStorage.getItem('systemWallpaper') || localStorage.getItem('ios_wallpaper');
    if (savedLsWp) {
      setWallpaper(savedLsWp);
    } else {
      setWallpaper(DEFAULT_WALLPAPER);
      void getHeavyItem<string>('systemWallpaper').then((idbWp) => {
        if (idbWp && typeof idbWp === 'string' && idbWp.length > 0) {
          setWallpaper(idbWp);
        }
      });
    }
    setNotes(safeReadJson('ios_notes', INITIAL_NOTES));
    setReminders(safeReadJson('ios_reminders', INITIAL_REMINDERS));
    setEvents(safeReadJson('ios_events', INITIAL_EVENTS));
    const loadedMails = safeReadJson('ios_mails', INITIAL_MAILS);
    const isAndroidReload = readDeviceModel() === 'android';
    const { mails: sanitizedReloadMails, changed: mailsChanged } = sanitizeMailsForDevice(
      loadedMails,
      isAndroidReload,
      { phoneLabel: isAndroidReload ? readAndroidPhoneName() : undefined }
    );
    if (mailsChanged) {
      try {
        localStorage.setItem('ios_mails', JSON.stringify(sanitizedReloadMails));
      } catch {
        // ignore
      }
    }
    setMails(sanitizedReloadMails);
    setChats(safeReadJson('ios_chats', INITIAL_CHATS));
    const nextSongs = safeReadJson('ios_songs', INITIAL_SONGS);
    setSongs(nextSongs);
    setActiveSong(nextSongs[0] || INITIAL_SONGS[0]);
    setIsPlaying(false);
    setStoreItems(safeReadJson('ios_store_items', INITIAL_STORE_ITEMS));
    setOsSessionVersion((v) => v + 1);
  };

  useEffect(() => {
    const onICloudProfileChanged = () => {
      const fn = localStorage.getItem('ios_firstName');
      const ln = localStorage.getItem('ios_lastName');
      if (fn !== null) setFirstName(fn);
      if (ln !== null) setLastName(ln);
    };

    const onTriggerDeviceReset = async (e: Event) => {
      const detail = (e as CustomEvent<{ keptAppIds?: string[] }>).detail;
      const keptAppIds = withAlwaysKeptAppIds(
        Array.isArray(detail?.keptAppIds) ? detail.keptAppIds : []
      );
      setOpenApps([]);
      setActiveApp(null);
      setIsSwitcherOpen(false);
      setSetupOverlayMode({ type: 'reset_loading', keptAppIds });
      await executeSelectiveDeviceReset(keptAppIds);
    };

    const onTriggerAddICloud = () => {
      setOpenApps([]);
      setActiveApp(null);
      setIsSwitcherOpen(false);
      setSetupOverlayMode({ type: 'setup_wizard', source: 'add_icloud' });
    };

    const onTriggerSwitchICloud = async (e: Event) => {
      const detail = (e as CustomEvent<{ account?: ICloudAccountProfile }>).detail;
      const target = detail?.account;
      if (!target) return;
      setOpenApps([]);
      setActiveApp(null);
      setIsSwitcherOpen(false);
      setSetupOverlayMode({ type: 'switching_icloud', targetName: target.icloudName });
      await Promise.all([
        switchToICloudAccount(target.id),
        new Promise((res) => window.setTimeout(res, 1900)),
      ]);
      reloadOsStateFromStorage();
      setSetupOverlayMode(null);
      triggerNotification('iCloud', `Switched to ${target.icloudName} (${target.icloudEmail}).`);
      addLog(`iCloud: Switched active account to ${target.icloudName}.`);
    };

    const onTriggerActivateIPhone = (e: Event) => {
      const detail = (e as CustomEvent<{ device?: ActivateNewDeviceHardwareConfig }>).detail;
      if (!detail?.device) return;
      setOpenApps([]);
      setActiveApp(null);
      setIsSwitcherOpen(false);
      setSetupOverlayMode({
        type: 'activate_select_apps',
        device: {
          ...detail.device,
          previousWallpaper: wallpaperRef.current,
        },
      });
    };

    const onTriggerSwitchDevice = async (e: Event) => {
      const detail = (e as CustomEvent<{ storageItem?: any }>).detail;
      const targetItem = detail?.storageItem;
      if (!targetItem) return;
      const label = `${
        targetItem.deviceModelType === 'Android'
          ? targetItem.androidPhoneName || DEFAULT_ANDROID_PHONE_NAME
          : targetItem.deviceModelType || 'iPhone 17 Pro'
      } · ${formatChassisColorLabel(
        targetItem.deviceColor
      )} · ${targetItem.deviceStorage || '256GB'}`;
      setOpenApps([]);
      setActiveApp(null);
      setIsSwitcherOpen(false);
      setSetupOverlayMode({ type: 'switching_device', targetLabel: label });
      await Promise.all([
        switchToActivatedStorageDevice(targetItem),
        new Promise((res) => window.setTimeout(res, 250)),
      ]);
      reloadOsStateFromStorage();
      setSetupOverlayMode(null);
      triggerNotification('Device Switched', `Now using ${label}.`);
      addLog(`Hardware Switch: Switched active device to ${label}.`);
    };

    const onTriggerDeleteICloud = async (e: Event) => {
      const detail = (e as CustomEvent<{ account?: ICloudAccountProfile }>).detail;
      const target = detail?.account;
      if (!target) return;
      const result = await deleteICloudAccount(target.id);
      if (!result.ok) return;

      const label = target.icloudEmail || target.mailEmail || target.icloudName;
      if (result.deletedActive) {
        setOpenApps([]);
        setActiveApp(null);
        setIsSwitcherOpen(false);
        reloadOsStateFromStorage();
        if (result.needsSetup) {
          setSetupOverlayMode({ type: 'setup_wizard', source: 'reset' });
          triggerNotification(
            'Account Deleted',
            `${label} and its data were deleted. Kept apps remain safe.`
          );
        } else if (result.switchedTo) {
          triggerNotification(
            'Account Deleted',
            `Deleted ${label}. Switched to ${result.switchedTo.icloudName}.`
          );
        }
      } else {
        triggerNotification(
          'Account Deleted',
          `${label} and its saved data were permanently deleted.`
        );
      }
      addLog(`Account: Permanently deleted ${label} (kept apps preserved).`);
    };

    const onLifeProfileUpdated = () => {
      const active = readActiveLifeProfile();
      if (active) {
        setFirstName(active.firstName);
        setLastName(active.lastName);
      }
    };
    const onOpenLifeAuthGate = (e: Event) => {
      const detail = (e as CustomEvent<{ mode?: 'login' | 'register'; allowCancel?: boolean }>).detail;
      const hasProfile = Boolean(getActiveLifeEmail() && readActiveLifeProfile());
      setLifeAuthGateState({
        open: true,
        mode: detail?.mode || (hasProfile ? 'login' : 'register'),
        allowCancel: Boolean(detail?.allowCancel && hasProfile),
      });
    };
    const onLifeProfileSyncRequest = () => {
      scheduleSyncProfileToFirebase(1200);
    };

    window.addEventListener(ICLOUD_UPDATED_EVENT, onICloudProfileChanged);
    window.addEventListener(LIFE_PROFILE_UPDATED_EVENT, onLifeProfileUpdated);
    window.addEventListener(LIFE_AUTH_GATE_OPEN_EVENT, onOpenLifeAuthGate);
    window.addEventListener(LIFE_PROFILE_SYNC_EVENT, onLifeProfileSyncRequest);
    window.addEventListener('ios_trigger_device_reset', onTriggerDeviceReset);
    window.addEventListener('ios_trigger_add_icloud', onTriggerAddICloud);
    window.addEventListener('ios_trigger_switch_icloud', onTriggerSwitchICloud);
    window.addEventListener('ios_trigger_delete_icloud', onTriggerDeleteICloud);
    window.addEventListener('ios_trigger_activate_iphone', onTriggerActivateIPhone);
    window.addEventListener('ios_trigger_switch_device', onTriggerSwitchDevice);
    return () => {
      window.removeEventListener(ICLOUD_UPDATED_EVENT, onICloudProfileChanged);
      window.removeEventListener(LIFE_PROFILE_UPDATED_EVENT, onLifeProfileUpdated);
      window.removeEventListener(LIFE_AUTH_GATE_OPEN_EVENT, onOpenLifeAuthGate);
      window.removeEventListener(LIFE_PROFILE_SYNC_EVENT, onLifeProfileSyncRequest);
      window.removeEventListener('ios_trigger_device_reset', onTriggerDeviceReset);
      window.removeEventListener('ios_trigger_add_icloud', onTriggerAddICloud);
      window.removeEventListener('ios_trigger_switch_icloud', onTriggerSwitchICloud);
      window.removeEventListener('ios_trigger_delete_icloud', onTriggerDeleteICloud);
      window.removeEventListener('ios_trigger_activate_iphone', onTriggerActivateIPhone);
      window.removeEventListener('ios_trigger_switch_device', onTriggerSwitchDevice);
    };
  }, []);

  const horizontalScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = horizontalScrollRef.current;
    if (!el) return;
    const centerHorizontally = () => {
      if (el.scrollWidth > el.clientWidth) {
        el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      }
    };
    centerHorizontally();
    const rafId = requestAnimationFrame(centerHorizontally);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Extract installed extras that should render on home grid
  const installedExtraApps = storeItems.filter(item => item.isInstalled);

  return (
    <div id="simulator_desktop_backdrop" className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col justify-between font-sans relative overflow-x-hidden overflow-y-auto">
      
      {/* Decorative ambient blurred backgrounds */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-[130px]"></div>
        <div className="absolute bottom-[-10%] right-[-1%] w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[140px]"></div>
      </div>

      {/* Snug device layout with equal small horizontal padding so left & right side buttons are both reachable */}
      <div ref={horizontalScrollRef} className="w-full flex-grow flex items-center py-6 relative z-10 overflow-x-auto">
        <div className="w-max min-w-full shrink-0 flex items-center justify-center">
          {/* Center Screen: Laptop / Desktop System OR physical Phone Bezel */}
          {isSystemActive && activeSystem ? (
            <div className="flex justify-center w-full py-2 px-2">
              <LaptopFrame
                system={activeSystem}
                taskbarApps={systemTaskbarApps}
                systemWallpaper={activeSystemWallpaper}
                faceIdEnabled={systemFaceIdEnabled}
                fingerprintEnabled={systemFingerprintEnabled}
                systemTime={systemTime}
                phoneFirstName={firstName}
                phoneLastName={lastName}
                onExitToPhone={() => setActiveSystemSpec(null)}
                onTriggerNotification={triggerNotification}
                renderAppWindow={(appId) => (
                  <AppScreens
                    appId={appId}
                    notes={notes}
                    setNotes={setNotes}
                    reminders={reminders}
                    setReminders={setReminders}
                    events={events}
                    setEvents={setEvents}
                    mails={mails}
                    setMails={setMails}
                    chats={chats}
                    setChats={setChats}
                    songs={songs}
                    setSongs={setSongs}
                    activeSong={activeSong}
                    setActiveSong={setActiveSong}
                    isPlaying={isPlaying}
                    setIsPlaying={setIsPlaying}
                    storeItems={storeItems}
                    setStoreItems={setStoreItems}
                    wallpaper={wallpaper}
                    setWallpaper={setWallpaper}
                    systemTime={systemTime}
                    setSystemTime={setSystemTime}
                    onTriggerNotification={triggerNotification}
                    addLog={addLog}
                    onChangeTime={handleChangeTime}
                    firstName={firstName}
                    setFirstName={setFirstName}
                    lastName={lastName}
                    setLastName={setLastName}
                    setActiveApp={openApp}
                    pendingPayment={pendingPayment}
                    setPendingPayment={setPendingPayment}
                    isSystemBrowser={true}
                  />
                )}
              />
            </div>
          ) : (
          <div className="flex justify-center shrink-0 py-2 px-2" id="iphone_frame_container">
          <DeviceFrame 
            activeApp={activeApp} 
            onHomeClick={handleHomeClick} 
            onUnlock={() => {
              setIsSwitcherOpen(false);
              setActiveApp(null);
              addLog("Device unlocked to Home Screen.");
            }}
            onHomeLongPress={() => {
              setIsSwitcherOpen(true);
              addLog("Switcher triggered via homeindicator longpress.");
            }}
            wallpaper={wallpaper}
            activeSong={activeSong}
            isPlaying={isPlaying}
            setIsPlaying={setIsPlaying}
            systemTime={systemTime}
            globalNotification={globalNotification}
            onClearNotification={handleClearNotification}
            onLaunchApp={handleAppClick}
            songs={songs}
            setActiveSong={setActiveSong}
            setPlaybackSeconds={setPlaybackSeconds}
          >
            <AnimatePresence mode="wait">
              {isSwitcherOpen ? (
                <motion.div
                  id="rendered_switcher_view"
                  key="switcher"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  className="w-full h-full bg-zinc-950"
                >
                  <div id="app_switcher_overlay" className="flex flex-col h-full bg-zinc-950 text-white font-sans px-4 pb-4 pt-12 justify-between select-none">
                    
                    {/* Switcher Header */}
                    <div className="text-center pt-2 shrink-0">
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#00C37A]">App Switcher</p>
                      <span className="text-[8.5px] text-zinc-400">Tap a card to maximize session or click '✕' to terminate</span>
                    </div>

                    {/* Horizontal scroll grid */}
                    {openApps.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                        <Layers className="w-8 h-8 text-zinc-700 mb-2 animate-pulse" />
                        <h4 className="text-xs font-bold text-zinc-400">No Open Apps</h4>
                        <span className="text-[9px] text-zinc-650 mt-1">Ready for iOS sessions</span>
                      </div>
                    ) : (
                      <div id="switcher_cards_scroller" className="flex-1 flex items-center gap-3.5 overflow-x-auto py-4 px-1 scrollbar-none snap-x snap-mandatory">
                        {openApps.map(appId => {
                          const appConfig = [...INITIAL_APPS, ...DOCK_APPS].find(a => a.id === appId);
                          const appName =
                            appId === 'appstore' && readDeviceModel() === 'android'
                              ? 'Play Store'
                              : appConfig?.name || appId;
                          
                          return (
                            <div 
                              id={`switcher_card_${appId}`}
                              key={appId}
                              onClick={() => {
                                setActiveApp(appId);
                                setIsSwitcherOpen(false);
                                addLog(`Switcher: Maximized ${appName}`);
                              }}
                              className="w-[180px] h-[300px] rounded-[28px] bg-zinc-900 border border-zinc-800 shadow-2xl relative flex flex-col justify-between shrink-0 snap-center select-none active:scale-98 transition duration-200 cursor-pointer overflow-hidden p-[1px]"
                            >
                              {/* Card Header & Tiny Close Icon */}
                              <div className="p-3 bg-zinc-900 border-b border-zinc-850 flex items-center justify-between shrink-0 z-10">
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className={`w-5 h-5 rounded-lg ${appConfig?.color || 'bg-zinc-700'} flex items-center justify-center text-[8.5px] font-black shrink-0`}>
                                    {appName[0].toUpperCase()}
                                  </div>
                                  <span className="text-[9.5px] font-extrabold truncate text-zinc-100">{appName}</span>
                                </div>

                                <button
                                  id={`switcher_force_close_${appId}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOpenApps(prev => prev.filter(id => id !== appId));
                                    if (activeApp === appId) {
                                      setActiveApp(null);
                                    }
                                    addLog(`Switcher: Terminated ${appName}`);
                                  }}
                                  className="w-5 h-5 rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/30 flex items-center justify-center shadow-md active:scale-95 cursor-pointer z-50 text-[10px] font-black hover:bg-rose-500 hover:text-white"
                                  title={`Terminate ${appName}`}
                                >
                                  ✕
                                </button>
                              </div>

                              {/* Preview Card Area */}
                              <div className="flex-1 bg-zinc-950/60 m-2 rounded-[18px] flex flex-col justify-center items-center text-center p-3 border border-zinc-850 relative">
                                <div className="space-y-1.5 animate-fadeIn">
                                  <span className="text-[8px] uppercase tracking-widest font-black text-[#00C37A] font-mono">Session Live</span>
                                  <p className="text-[11px] font-extrabold text-[#00C37A]">{appName}</p>
                                  <span className="text-[8px] opacity-40 block font-mono">Sim. Background Port</span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Switcher Back to Home btn */}
                    <div className="pb-1 text-center shrink-0">
                      <button
                        id="switcher_close_btn_home"
                        onClick={() => setIsSwitcherOpen(false)}
                        className="py-1.5 px-5 bg-zinc-900 hover:bg-opacity-80 text-zinc-350 font-black text-[9px] uppercase tracking-widest rounded-xl border border-zinc-800 active:scale-95"
                      >
                        Close Switcher
                      </button>
                    </div>
                  </div>
                </motion.div>
              ) : isMultitaskActive ? (
                <div
                  id="zfold_multitask_container"
                  className="w-full h-full flex flex-row overflow-hidden bg-black relative"
                >
                  {(['left', 'right'] as const).map((side, idx) => {
                    const sideAppId = multitask[side];
                    const otherAppId = multitask[side === 'left' ? 'right' : 'left'];
                    const getAppTitle = (id: string) => {
                      const raw =
                        [...INITIAL_APPS, ...DOCK_APPS, { id: 'calculator', name: 'Calculator' }, { id: 'files', name: 'Files' }].find(
                          (a) => a.id === id
                        )?.name || id;
                      return id === 'appstore' && isGoogleAccountDevice(readDeviceModel())
                        ? 'Play Store'
                        : raw;
                    };
                    const selectableApps = [
                      ...INITIAL_APPS,
                      ...DOCK_APPS,
                      { id: 'calculator', name: 'Calculator' },
                      { id: 'metabusiness', name: 'Meta Business' },
                    ].filter((a, i, arr) => arr.findIndex((x) => x.id === a.id) === i && a.id !== otherAppId);

                    return (
                      <div
                        key={`mt_${side}`}
                        className={`flex-1 min-w-0 h-full flex flex-col overflow-hidden bg-zinc-950 ${
                          idx === 0 ? 'border-r-[3px] border-zinc-800' : ''
                        }`}
                      >
                        <div className="pt-9 pb-1.5 px-2.5 bg-zinc-900 border-b border-white/10 flex items-center justify-between gap-2 shrink-0 z-20">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Columns2 className="w-3 h-3 text-sky-400 shrink-0" />
                            <span className="text-[10px] font-extrabold text-white truncate">
                              {sideAppId ? getAppTitle(sideAppId) : `Pick App (${side === 'left' ? 'Left' : 'Right'})`}
                            </span>
                          </div>
                          {sideAppId && (
                            <button
                              type="button"
                              onClick={() => {
                                if (sideAppId === 'files') clearActiveViewedFile();
                                setMultitask((prev) => {
                                  const next = { ...prev, [side]: null };
                                  if (!next.left && !next.right) {
                                    setActiveApp(null);
                                  } else {
                                    setActiveApp(next.left || next.right);
                                  }
                                  return next;
                                });
                              }}
                              className="w-5 h-5 rounded-full bg-white/10 hover:bg-rose-500/80 text-white flex items-center justify-center transition cursor-pointer shrink-0"
                              title="Close this side"
                            >
                              <XIcon className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        <div className="flex-1 min-h-0 relative overflow-hidden [transform:translate3d(0,0,0)]">
                          {sideAppId ? (
                            <AppScreens
                              appId={sideAppId}
                              notes={notes}
                              setNotes={setNotes}
                              reminders={reminders}
                              setReminders={setReminders}
                              events={events}
                              setEvents={setEvents}
                              mails={mails}
                              setMails={setMails}
                              chats={chats}
                              setChats={setChats}
                              songs={songs}
                              setSongs={setSongs}
                              activeSong={activeSong}
                              setActiveSong={setActiveSong}
                              isPlaying={isPlaying}
                              setIsPlaying={setIsPlaying}
                              storeItems={storeItems}
                              setStoreItems={setStoreItems}
                              wallpaper={wallpaper}
                              setWallpaper={setWallpaper}
                              systemTime={systemTime}
                              setSystemTime={setSystemTime}
                              onTriggerNotification={triggerNotification}
                              addLog={addLog}
                              onChangeTime={handleChangeTime}
                              firstName={firstName}
                              setFirstName={setFirstName}
                              lastName={lastName}
                              setLastName={setLastName}
                              setActiveApp={(nextId) => {
                                if (nextId) {
                                  setMultitask((prev) => ({ ...prev, [side]: nextId }));
                                } else {
                                  setMultitask((prev) => {
                                    const next = { ...prev, [side]: null };
                                    if (!next.left && !next.right) setActiveApp(null);
                                    return next;
                                  });
                                }
                              }}
                              pendingPayment={pendingPayment}
                              setPendingPayment={setPendingPayment}
                            />
                          ) : (
                            <div className="h-full overflow-y-auto p-3 space-y-2 bg-zinc-950 text-white">
                              <p className="text-[10px] text-zinc-400 text-center pb-1">
                                Select an app for the {side} screen while the other stays open:
                              </p>
                              <div className="grid grid-cols-2 gap-1.5">
                                {selectableApps.map((app) => (
                                  <button
                                    key={app.id}
                                    type="button"
                                    onClick={() =>
                                      setMultitask((prev) => ({ ...prev, [side]: app.id }))
                                    }
                                    className="p-2 rounded-xl bg-white/5 hover:bg-sky-500/20 border border-white/10 hover:border-sky-400/50 text-[10px] font-bold text-white truncate transition cursor-pointer"
                                  >
                                    {getAppTitle(app.id)}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : activeApp === null ? (
                <motion.div
                  id="rendered_homescreen_view"
                  key="home"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.22 }}
                  className="w-full h-full pt-13"
                >
                  <HomeScreen 
                    onAppClick={handleAppClick}
                    installedExtraApps={installedExtraApps}
                    homePages={homePages}
                    setHomePages={setHomePages}
                    dockApps={DOCK_APPS}
                    wallpaper={wallpaper}
                    events={events}
                  />
                </motion.div>
              ) : (
                <div className="app-window active-app w-full h-full min-h-0 top-0 relative overflow-hidden rounded-[inherit] flex flex-col" id="active_app_window">
                  {openApps.map(openAppId => {
                    const isAppActive = activeApp === openAppId;
                    return (
                      <div 
                        key={`persistent_app_${osSessionVersion}_${openAppId}`} 
                        className={isAppActive ? "app-window active-app w-full h-full min-h-0 flex-1 flex flex-col overflow-hidden rounded-[inherit]" : "hidden"}
                      >
                        <AppScreens 
                          appId={openAppId} 
                          notes={notes}
                          setNotes={setNotes}
                          reminders={reminders}
                          setReminders={setReminders}
                          events={events}
                          setEvents={setEvents}
                          mails={mails}
                          setMails={setMails}
                          chats={chats}
                          setChats={setChats}
                          songs={songs}
                          setSongs={setSongs}
                          activeSong={activeSong}
                          setActiveSong={setActiveSong}
                          isPlaying={isPlaying}
                          setIsPlaying={setIsPlaying}
                          storeItems={storeItems}
                          setStoreItems={setStoreItems}
                          wallpaper={wallpaper}
                          setWallpaper={setWallpaper}
                          systemTime={systemTime}
                          setSystemTime={setSystemTime}
                          onTriggerNotification={triggerNotification}
                          addLog={addLog}
                          onChangeTime={handleChangeTime}
                          firstName={firstName}
                          setFirstName={setFirstName}
                          lastName={lastName}
                          setLastName={setLastName}
                          setActiveApp={openApp}
                          pendingPayment={pendingPayment}
                          setPendingPayment={setPendingPayment}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </AnimatePresence>

            {/* Background Apps Engine for non-active apps when user is on Home screen or in Switcher */}
            {(isSwitcherOpen || activeApp === null) && (
              <div className="hidden" id="background_apps_engine">
                {openApps.map(openAppId => (
                  <div key={`bg_engine_${osSessionVersion}_${openAppId}`}>
                    <AppScreens 
                      appId={openAppId} 
                      notes={notes}
                      setNotes={setNotes}
                      reminders={reminders}
                      setReminders={setReminders}
                      events={events}
                      setEvents={setEvents}
                      mails={mails}
                      setMails={setMails}
                      chats={chats}
                      setChats={setChats}
                      songs={songs}
                      setSongs={setSongs}
                      activeSong={activeSong}
                      setActiveSong={setActiveSong}
                      isPlaying={isPlaying}
                      setIsPlaying={setIsPlaying}
                      storeItems={storeItems}
                      setStoreItems={setStoreItems}
                      wallpaper={wallpaper}
                      setWallpaper={setWallpaper}
                      systemTime={systemTime}
                      setSystemTime={setSystemTime}
                      onTriggerNotification={triggerNotification}
                      addLog={addLog}
                      onChangeTime={handleChangeTime}
                      firstName={firstName}
                      setFirstName={setFirstName}
                      lastName={lastName}
                      setLastName={setLastName}
                      setActiveApp={openApp}
                      pendingPayment={pendingPayment}
                      setPendingPayment={setPendingPayment}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Full-screen iOS Reset Boot Loader, Activate iPhone, iCloud Switcher Loader & Setup Assistant */}
            {setupOverlayMode && (
              <IPhoneSetupOverlay
                mode={setupOverlayMode}
                onResetLoadingDone={() => {
                  setSetupOverlayMode({ type: 'setup_wizard', source: 'reset' });
                }}
                onConfirmActivateApps={async (keptAppIds, device) => {
                  const enforcedKeptIds = withAlwaysKeptAppIds(keptAppIds);
                  const outgoingAccountId = getActiveICloudAccountId();
                  const preResetDevices = ensureBaseDeviceSeededInStorage(outgoingAccountId)
                    .filter(isUsableStorageDevice)
                    .map((d) =>
                      d.isCurrentDevice && !d.activatedAccountId && outgoingAccountId
                        ? { ...d, hasBeenActivated: true, activatedAccountId: outgoingAccountId }
                        : d
                    );
                  const devicePool =
                    device.model === 'iPhone12Pro' || device.model === 'iPhone13Pro'
                      ? getWallpapersForDevice(device.model).map((w) => w.value)
                      : null;
                  const freshWp =
                    devicePool && devicePool.length > 0
                      ? devicePool[0]
                      : pickNewDistinctWallpaper(device.previousWallpaper ?? wallpaperRef.current);
                  const enrichedDevice: ActivateNewDeviceHardwareConfig = {
                    ...device,
                    presetNewWallpaper: freshWp,
                    preservedPhysicalDevices: preResetDevices,
                    outgoingAccountId,
                  };
                  setSetupOverlayMode({
                    type: 'activate_loading',
                    keptAppIds: enforcedKeptIds,
                    device: enrichedDevice,
                  });
                  await executeSelectiveDeviceReset(enforcedKeptIds, { excludeWallpaper: true });
                  setDeviceModel(enrichedDevice.model);
                  setPhoneChassisColor(enrichedDevice.color);
                  setDeviceStorage(enrichedDevice.storage);
                  if (enrichedDevice.model === 'android') {
                    setAndroidPhoneName(enrichedDevice.androidPhoneName || DEFAULT_ANDROID_PHONE_NAME);
                    setAndroidCameraType(enrichedDevice.androidCameraType || DEFAULT_ANDROID_CAMERA_TYPE);
                    setAndroidInterfaceType(enrichedDevice.androidInterfaceType || DEFAULT_ANDROID_INTERFACE_TYPE);
                    setAndroidBatteryMah(enrichedDevice.androidBatteryMah || DEFAULT_ANDROID_BATTERY_MAH);
                    setAndroidHasSideFingerprint(Boolean(enrichedDevice.androidHasSideFingerprint));
                  } else {
                    setAndroidHasSideFingerprint(false);
                  }
                  setWallpaper(freshWp);
                  try {
                    localStorage.setItem('systemWallpaper', freshWp);
                    localStorage.setItem('ios_wallpaper', freshWp);
                  } catch {
                    // ignore
                  }
                  void setHeavyItem('systemWallpaper', freshWp).catch(() => {});
                }}
                onActivateLoadingDone={async (device) => {
                  const activeLife = readActiveLifeProfile();
                  if (activeLife?.email) {
                    const avatarDataUrl = await loadProfileAvatar(activeLife.email).catch(() => null);
                    const fullName =
                      activeLife.fullName?.trim() ||
                      `${activeLife.firstName || ''} ${activeLife.lastName || ''}`.trim() ||
                      activeLife.email.split('@')[0] ||
                      'User';
                    await completeICloudSetupAndActivate({
                      icloudName: fullName,
                      icloudEmail: activeLife.email,
                      mailEmail: activeLife.email,
                      mailName: fullName,
                      avatarDataUrl,
                      resetAllAppsFirst: false,
                      isAddingAccountToCurrentPhone: false,
                      newDeviceHardware: device,
                    });
                    reloadOsStateFromStorage();
                    setSetupOverlayMode(null);
                    const activeModel = readDeviceModel();
                    const welcomeTitle =
                      activeModel === 'android'
                        ? `Welcome to ${readAndroidPhoneName()}`
                        : `Welcome to ${formatDeviceModelLabel(activeModel)}`;
                    triggerNotification(
                      welcomeTitle,
                      `Switched using your Gmail account (${activeLife.email}).`
                    );
                    addLog(`Device Setup: Activated ${welcomeTitle} with ${activeLife.email}.`);
                    return;
                  }
                  setSetupOverlayMode(null);
                  setLifeAuthGateState({ open: true, mode: 'login', allowCancel: false });
                }}
                onCancelActivate={() => setSetupOverlayMode(null)}
                onCompleteSetup={(profile) => {
                  reloadOsStateFromStorage();
                  setSetupOverlayMode(null);
                  const activeModel = readDeviceModel();
                  const welcomeTitle =
                    activeModel === 'android'
                      ? `Welcome to ${readAndroidPhoneName()}`
                      : `Welcome to ${formatDeviceModelLabel(activeModel)}`;
                  triggerNotification(
                    welcomeTitle,
                    `Signed in as ${profile.icloudName} (${profile.mailEmail}).`
                  );
                  addLog(`Device Setup: Started with ${profile.mailEmail}.`);
                }}
                onCancelAddICloud={() => setSetupOverlayMode(null)}
              />
            )}

            {/* Mandatory Life Profile Login / Registration Gate (Gmail on Android / iCloud on iOS) */}
            {lifeAuthGateState.open && !setupOverlayMode && (
              <LifeAuthGate
                initialMode={lifeAuthGateState.mode}
                allowCancel={lifeAuthGateState.allowCancel}
                onCancel={() =>
                  setLifeAuthGateState((prev) => ({ ...prev, open: false }))
                }
                onAuthenticated={(profile, isNewAccount) => {
                  setLifeAuthGateState({ open: false, mode: 'login', allowCancel: false });
                  setFirstName(profile.firstName);
                  setLastName(profile.lastName);
                  setOpenApps([]);
                  setActiveApp(null);
                  setIsSwitcherOpen(false);
                  setOsSessionVersion((v) => v + 1);
                  triggerNotification(
                    isNewAccount ? 'Account Created' : 'Welcome Back',
                    isNewAccount
                      ? `Welcome, ${profile.fullName}! Your balances start at ₦0.`
                      : `Signed in as ${profile.email}.`
                  );
                  addLog(
                    `Profile: ${isNewAccount ? 'Created' : 'Loaded'} ${profile.email}.`
                  );
                }}
              />
            )}
          </DeviceFrame>
          </div>
          )}
        </div>
      </div>

      {/* Humble footer */}
      <footer className="text-center py-4 border-t border-slate-900 bg-slate-950/80 shrink-0 z-10">
        <p className="text-[10px] text-slate-500 tracking-wide font-medium">Mobile Web Simulator • Powered by React & Tailwind 4 • Designed and Built in AI Studio</p>
      </footer>
    </div>
  );
}
