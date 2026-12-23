import React, { useState, useEffect, useRef } from 'react';
import {
  Warehouse,
  Clock,
  CheckCircle2,
  Image as ImageIcon,
  ChevronLeft,
  Globe,
  MapPin,
  Lock,
  Fuel,
  Navigation,
  Settings,
  Sun,
  Moon,
  Wrench,
  Banknote,
  AlertTriangle,
  Copy,
  Check,
  ShieldCheck,
  ArrowRight,
  Users,
  Car,
  X,
} from 'lucide-react';
import {
  GarageVehicle,
  GarageCheckoutSession,
  POLANCO_GARAGE_EVENT,
  GARAGE_CHECKOUT_EVENT,
  GARAGE_THEME_EVENT,
  LOCAL_DELIVERY_MS,
  FOREIGN_DELIVERY_MS,
  FUEL_PRICE_PER_LITER_NGN,
  readUserGarage,
  writeUserGarage,
  readGarageTheme,
  writeGarageTheme,
  readGarageCheckoutSession,
  writeGarageCheckoutSession,
  loadVehicleImagesFromDB,
  formatPolancoPrice,
  generateTenDigitAccountNumber,
  rollGoodResaleDropPercentage,
  calculateResaleQuote,
  calculateRepairCostNGN,
  sellGarageVehicle,
  findMatchingGarageMoniPayTransfer,
  completeGarageCheckout,
  dispatchGarageEmail,
  buildDriveArrivalEmail,
  buildBreakdownAlertEmail,
} from '../lib/polanco';
import {
  getSimulatedTime,
  SIMULATED_TIME_OFFSET_EVENT,
  SIMULATED_TIME_OFFSET_KEY,
} from '../lib/time';

interface GarageAppProps {
  systemTime: Date;
  onTriggerNotification?: (title: string, body: string) => void;
  addLog?: (msg: string) => void;
  setActiveApp?: (appId: string | null) => void;
}

type GarageTab = 'garage' | 'refuel' | 'drive' | 'settings';

function getStrictDeliveryTimestamp(car: GarageVehicle): number {
  if (typeof car.deliveryTimestamp === 'number' && Number.isFinite(car.deliveryTimestamp)) {
    return car.deliveryTimestamp;
  }
  if (typeof car.deliveryAt === 'number' && Number.isFinite(car.deliveryAt)) {
    return car.deliveryAt;
  }
  const basePurchasedAt =
    typeof car.purchasedAt === 'number' && Number.isFinite(car.purchasedAt)
      ? car.purchasedAt
      : getSimulatedTime();
  return basePurchasedAt + (car.country === 'Abroad' ? FOREIGN_DELIVERY_MS : LOCAL_DELIVERY_MS);
}

function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return '00:00:00';
  const totalSeconds = Math.floor(msRemaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  const hh = hours.toString().padStart(2, '0');
  const mm = mins.toString().padStart(2, '0');
  const ss = secs.toString().padStart(2, '0');

  return days > 0 ? `${days}d ${hh}:${mm}:${ss}` : `${hh}:${mm}:${ss}`;
}

/**
 * Isolated memoized delivery countdown — ticks every second ONLY for in-transit cars
 * without re-rendering the entire Garage fleet list.
 */
const GarageDeliveryCountdown = React.memo(function GarageDeliveryCountdown({
  deliveryTimestamp,
  onDelivered,
}: {
  deliveryTimestamp: number;
  onDelivered: () => void;
}) {
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    Math.max(0, deliveryTimestamp - getSimulatedTime())
  );
  const onDeliveredRef = useRef(onDelivered);
  useEffect(() => {
    onDeliveredRef.current = onDelivered;
  }, [onDelivered]);

  useEffect(() => {
    const tick = () => {
      const rem = Math.max(0, deliveryTimestamp - getSimulatedTime());
      setRemainingMs(rem);
      if (rem <= 0) {
        onDeliveredRef.current();
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, tick);
    return () => {
      clearInterval(timer);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, tick);
    };
  }, [deliveryTimestamp]);

  return (
    <p className="text-xl font-mono font-black text-white tabular-nums tracking-wider">
      {formatCountdown(remainingMs)}
    </p>
  );
});

export const GarageApp: React.FC<GarageAppProps> = ({
  systemTime,
  onTriggerNotification,
  addLog,
  setActiveApp,
}) => {
  const [activeTab, setActiveTab] = useState<GarageTab>('garage');
  const [theme, setTheme] = useState<'light' | 'dark'>(readGarageTheme);
  const [garageCars, setGarageCars] = useState<GarageVehicle[]>(readUserGarage);
  const [imageMap, setImageMap] = useState<Record<string, string[]>>({});
  const [nowMs, setNowMs] = useState<number>(() => getSimulatedTime());

  // Detail & Sell State
  const [selectedCarId, setSelectedCarId] = useState<string | null>(null);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [transitNoticeId, setTransitNoticeId] = useState<string | null>(null);
  const [sellConfirmQuote, setSellConfirmQuote] = useState<{
    purchaseId: string;
    originalNGN: number;
    dropPct: number;
    resaleNGN: number;
  } | null>(null);
  const [garageBanner, setGarageBanner] = useState<{
    type: 'success' | 'warning' | 'error';
    title: string;
    msg: string;
  } | null>(null);

  // Refuel State
  const [refuelSelectedIds, setRefuelSelectedIds] = useState<string[]>([]);
  const [refuelLitersById, setRefuelLitersById] = useState<Record<string, number>>({});
  const [refuelError, setRefuelError] = useState<string | null>(null);

  // Drive & Convoy State
  const [driveMode, setDriveMode] = useState<'solo' | 'convoy'>('solo');
  const [driveSelectedIds, setDriveSelectedIds] = useState<string[]>([]);
  const [driveFrom, setDriveFrom] = useState<string>('Garage');
  const [driveTo, setDriveTo] = useState<string>('');
  const [driveDistance, setDriveDistance] = useState<string>('');
  const [driveError, setDriveError] = useState<string | null>(null);
  const [drivingProgress, setDrivingProgress] = useState<{
    active: boolean;
    secondsLeft: number;
    from: string;
    to: string;
    distanceKm: number;
    carNames: string[];
  } | null>(null);

  // Persistent Checkout Modal State (Refuel -> Garage Services, Repair -> Garage Mechanics)
  const [checkoutSession, setCheckoutSession] = useState<GarageCheckoutSession | null>(
    readGarageCheckoutSession
  );
  const [copiedField, setCopiedField] = useState<'acct' | 'amt' | null>(null);

  const systemTimeRef = useRef<Date>(systemTime);
  const driveTickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const driveDoneRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    systemTimeRef.current = systemTime;
  }, [systemTime]);

  useEffect(() => {
    return () => {
      if (driveTickRef.current) clearInterval(driveTickRef.current);
      if (driveDoneRef.current) clearTimeout(driveDoneRef.current);
    };
  }, []);

  // Sync userGarage from localStorage
  useEffect(() => {
    const sync = () => {
      setGarageCars(readUserGarage());
    };
    sync();
    window.addEventListener(POLANCO_GARAGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(POLANCO_GARAGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Sync Garage theme
  useEffect(() => {
    const syncTheme = () => {
      setTheme(readGarageTheme());
    };
    window.addEventListener(GARAGE_THEME_EVENT, syncTheme);
    return () => window.removeEventListener(GARAGE_THEME_EVENT, syncTheme);
  }, []);

  // Sync persistent checkout session
  useEffect(() => {
    const syncCheckout = () => {
      setCheckoutSession(readGarageCheckoutSession());
    };
    syncCheckout();
    window.addEventListener(GARAGE_CHECKOUT_EVENT, syncCheckout);
    window.addEventListener('storage', syncCheckout);
    return () => {
      window.removeEventListener(GARAGE_CHECKOUT_EVENT, syncCheckout);
      window.removeEventListener('storage', syncCheckout);
    };
  }, []);

  // Sync simulated time on time-skip events only (live 1s countdowns are isolated in GarageDeliveryCountdown)
  useEffect(() => {
    const refreshSimClock = () => {
      setNowMs(getSimulatedTime());
    };
    refreshSimClock();
    const onStorageChange = (e: StorageEvent) => {
      if (!e.key || e.key === SIMULATED_TIME_OFFSET_KEY) {
        refreshSimClock();
      }
    };
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, refreshSimClock);
    window.addEventListener('storage', onStorageChange);
    return () => {
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, refreshSimClock);
      window.removeEventListener('storage', onStorageChange);
    };
  }, []);

  // Load IndexedDB photos for garage cars
  useEffect(() => {
    let active = true;
    (async () => {
      const next: Record<string, string[]> = {};
      for (const car of garageCars) {
        next[car.id] = await loadVehicleImagesFromDB(car.id, car.imageIds);
      }
      if (active) setImageMap(next);
    })();
    return () => {
      active = false;
    };
  }, [garageCars]);

  // Persistent MoniPay Checkout Listener (polls localStorage.monipay_transactions every 1s)
  useEffect(() => {
    if (!checkoutSession) return;

    const checkPayment = () => {
      const liveSession = readGarageCheckoutSession();
      if (!liveSession) return;
      const matchedTxId = findMatchingGarageMoniPayTransfer(liveSession);
      if (!matchedTxId) return;

      const result = completeGarageCheckout(liveSession, matchedTxId, systemTimeRef.current);
      setCheckoutSession(null);

      if (result.sessionType === 'refuel') {
        setRefuelSelectedIds([]);
        setRefuelLitersById({});
        setGarageBanner({
          type: 'success',
          title: 'Refuel Complete',
          msg: `Updated fuel tanks for ${result.updatedCount} ${
            result.updatedCount === 1 ? 'vehicle' : 'vehicles'
          }.`,
        });
        onTriggerNotification?.(
          'Garage Services',
          `Refueling complete for ${result.updatedCount} ${
            result.updatedCount === 1 ? 'vehicle' : 'vehicles'
          }.`
        );
        addLog?.(
          `Garage Services: Paid ${formatPolancoPrice(
            liveSession.totalAmount,
            'NGN'
          )} for refuel.`
        );
      } else {
        setGarageBanner({
          type: 'success',
          title: 'Repair Certified',
          msg: `${result.repairedCarName || 'Vehicle'} restored to Good condition. Receipt sent to Gmail.`,
        });
        onTriggerNotification?.(
          'Garage Mechanics',
          `${result.repairedCarName || 'Vehicle'} repaired to Good condition.`
        );
        addLog?.(
          `Garage Mechanics: Paid ${formatPolancoPrice(
            liveSession.totalAmount,
            'NGN'
          )} for repair.`
        );
      }
    };

    checkPayment();
    const timer = setInterval(checkPayment, 1000);
    return () => clearInterval(timer);
  }, [checkoutSession?.sessionId]);

  const deliveredCars = garageCars.filter((car) => getStrictDeliveryTimestamp(car) - nowMs <= 0);
  const selectedCarRaw = selectedCarId
    ? garageCars.find((c) => c.purchaseId === selectedCarId) || null
    : null;
  const activeSelectedCar =
    selectedCarRaw && getStrictDeliveryTimestamp(selectedCarRaw) - nowMs <= 0
      ? selectedCarRaw
      : null;

  const isDark = theme === 'dark';
  const bgPage = isDark ? 'bg-[#09090B] text-zinc-100' : 'bg-[#F8FAFC] text-zinc-900';
  const bgHeader = isDark
    ? 'bg-zinc-950/90 border-zinc-800/80'
    : 'bg-white/95 border-zinc-200/80';
  const bgCard = isDark
    ? 'bg-zinc-900 border-zinc-800 text-zinc-100'
    : 'bg-white border-zinc-200/90 text-zinc-900 shadow-xs';
  const subText = isDark ? 'text-zinc-400' : 'text-zinc-500';
  const inputStyle = isDark
    ? 'bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600'
    : 'bg-zinc-50 border-zinc-200 text-zinc-900 placeholder:text-zinc-400';

  const handleCopyText = (val: string, field: 'acct' | 'amt') => {
    navigator.clipboard.writeText(val);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  };

  const handleToggleTheme = () => {
    const next = isDark ? 'light' : 'dark';
    setTheme(next);
    writeGarageTheme(next);
  };

  // ==================== SELL HANDLERS ====================
  const handleInitiateSell = (car: GarageVehicle) => {
    const dropOverride = car.healthStatus === 'Good' ? rollGoodResaleDropPercentage() : undefined;
    const quote = calculateResaleQuote(car, dropOverride);
    setSellConfirmQuote({
      purchaseId: car.purchaseId,
      originalNGN: quote.originalNGN,
      dropPct: quote.dropPct,
      resaleNGN: quote.resaleNGN,
    });
  };

  const handleConfirmSell = () => {
    if (!sellConfirmQuote) return;
    const sold = sellGarageVehicle(
      sellConfirmQuote.purchaseId,
      sellConfirmQuote.resaleNGN,
      systemTimeRef.current
    );
    if (sold) {
      setSelectedCarId(null);
      setSellConfirmQuote(null);
      setGarageBanner({
        type: 'success',
        title: 'Vehicle Sold',
        msg: `${sold.name} sold for ${formatPolancoPrice(
          sellConfirmQuote.resaleNGN,
          'NGN'
        )}. Credited to your MoniPay balance.`,
      });
      onTriggerNotification?.(
        'The Garage',
        `Sold ${sold.name} for ${formatPolancoPrice(
          sellConfirmQuote.resaleNGN,
          'NGN'
        )} (credited to MoniPay).`
      );
      addLog?.(
        `Garage: Sold ${sold.name} (${sold.healthStatus}) for ${formatPolancoPrice(
          sellConfirmQuote.resaleNGN,
          'NGN'
        )}.`
      );
    }
  };

  // ==================== REPAIR HANDLER ====================
  const handleInitiateRepair = (car: GarageVehicle) => {
    const repairFee = calculateRepairCostNGN(car);
    const accountNumber = generateTenDigitAccountNumber();
    const session: GarageCheckoutSession = {
      sessionId: `garage_repair_${Date.now()}`,
      sessionType: 'repair',
      accountNumber,
      accountName: 'Garage Mechanics',
      totalAmount: repairFee,
      createdAt: Date.now(),
      repairVehicle: {
        purchaseId: car.purchaseId,
        carName: car.name,
        condition: car.condition,
        healthStatus: car.healthStatus,
      },
    };
    writeGarageCheckoutSession(session);
    setCheckoutSession(session);
    addLog?.(
      `Garage Mechanics: Requested ${formatPolancoPrice(repairFee, 'NGN')} repair checkout (#${accountNumber}).`
    );
  };

  // ==================== REFUEL HANDLERS ====================
  const toggleRefuelSelect = (car: GarageVehicle) => {
    setRefuelError(null);
    setRefuelSelectedIds((prev) => {
      if (prev.includes(car.purchaseId)) {
        return prev.filter((id) => id !== car.purchaseId);
      }
      const space = Math.max(0, Number((car.tankCapacity - car.fuel).toFixed(2)));
      if ((refuelLitersById[car.purchaseId] ?? 0) <= 0 && space > 0) {
        setRefuelLitersById((curr) => ({
          ...curr,
          [car.purchaseId]: Math.min(space, Math.round(space)),
        }));
      }
      return [...prev, car.purchaseId];
    });
  };

  const setCarRefuelLiters = (car: GarageVehicle, liters: number) => {
    setRefuelError(null);
    const maxAllowed = Math.max(0, Number((car.tankCapacity - car.fuel).toFixed(2)));
    const clamped = Math.max(0, Math.min(maxAllowed, Number(liters) || 0));
    setRefuelLitersById((prev) => ({
      ...prev,
      [car.purchaseId]: clamped,
    }));
  };

  const selectedRefuelItems = refuelSelectedIds
    .map((id) => deliveredCars.find((c) => c.purchaseId === id))
    .filter((c): c is GarageVehicle => Boolean(c))
    .map((car) => ({
      car,
      liters: Math.max(
        0,
        Math.min(
          Number((car.tankCapacity - car.fuel).toFixed(2)),
          Number(refuelLitersById[car.purchaseId] || 0)
        )
      ),
    }))
    .filter((x) => x.liters > 0);

  const totalRefuelLiters = Number(
    selectedRefuelItems.reduce((sum, item) => sum + item.liters, 0).toFixed(2)
  );
  const totalRefuelCostNGN = Math.round(totalRefuelLiters * FUEL_PRICE_PER_LITER_NGN);

  const handlePayRefuel = () => {
    setRefuelError(null);
    if (refuelSelectedIds.length === 0) {
      setRefuelError('Select at least one delivered vehicle to refuel.');
      return;
    }
    if (selectedRefuelItems.length === 0 || totalRefuelCostNGN <= 0) {
      setRefuelError('Enter fuel liters (greater than 0) for at least one selected vehicle.');
      return;
    }

    const accountNumber = generateTenDigitAccountNumber();
    const session: GarageCheckoutSession = {
      sessionId: `garage_refuel_${Date.now()}`,
      sessionType: 'refuel',
      accountNumber,
      accountName: 'Garage Services',
      totalAmount: totalRefuelCostNGN,
      createdAt: Date.now(),
      refuelItems: selectedRefuelItems.map((item) => ({
        purchaseId: item.car.purchaseId,
        carName: item.car.name,
        liters: item.liters,
      })),
    };
    writeGarageCheckoutSession(session);
    setCheckoutSession(session);
    addLog?.(
      `Garage Services: Opened 10-digit MoniPay checkout (${formatPolancoPrice(
        totalRefuelCostNGN,
        'NGN'
      )} -> #${accountNumber}).`
    );
  };

  // ==================== DRIVE & CONVOY HANDLERS ====================
  const toggleDriveSelect = (car: GarageVehicle) => {
    setDriveError(null);
    if (driveMode === 'solo') {
      setDriveSelectedIds([car.purchaseId]);
      setDriveFrom(car.location || 'Garage');
    } else {
      setDriveSelectedIds((prev) => {
        const next = prev.includes(car.purchaseId)
          ? prev.filter((id) => id !== car.purchaseId)
          : [...prev, car.purchaseId];
        if (next.length === 1) {
          const single = deliveredCars.find((c) => c.purchaseId === next[0]);
          if (single) setDriveFrom(single.location || 'Garage');
        }
        return next;
      });
    }
  };

  const selectedDriveCars = driveSelectedIds
    .map((id) => deliveredCars.find((c) => c.purchaseId === id))
    .filter((c): c is GarageVehicle => Boolean(c));

  const parsedDistance = parseFloat(driveDistance);
  const validDistance = Number.isFinite(parsedDistance) && parsedDistance > 0 ? parsedDistance : 0;

  const handleStartDrive = (e: React.FormEvent) => {
    e.preventDefault();
    setDriveError(null);

    const fromLoc = driveFrom.trim();
    const toLoc = driveTo.trim();

    if (selectedDriveCars.length === 0) {
      setDriveError(
        driveMode === 'solo'
          ? 'Please select a vehicle for your drive.'
          : 'Please select vehicles for your convoy.'
      );
      return;
    }
    if (driveMode === 'convoy' && selectedDriveCars.length < 2) {
      setDriveError('Convoy mode requires selecting at least 2 vehicles.');
      return;
    }
    if (!fromLoc || !toLoc) {
      setDriveError('Please enter both "From" and "To" locations.');
      return;
    }
    if (validDistance <= 0) {
      setDriveError('Please enter a valid positive Distance in km.');
      return;
    }

    // Fuel sufficiency validation for ALL selected vehicles
    const shortages: string[] = [];
    for (const car of selectedDriveCars) {
      const rate = car.efficiencyKmPerLiter || 10;
      const needed = Number((validDistance / rate).toFixed(2));
      if (car.fuel < needed) {
        shortages.push(
          `${car.name} needs ${needed.toFixed(2)}L (has ${car.fuel.toFixed(2)}L)`
        );
      }
    }

    if (shortages.length > 0) {
      setDriveError(`Insufficient fuel: ${shortages.join(' • ')}. Refuel before driving.`);
      return;
    }

    // Snapshot trip parameters and run 5-second Driving... overlay
    const snapshotIds = selectedDriveCars.map((c) => c.purchaseId);
    const snapshotMode = driveMode;

    setDrivingProgress({
      active: true,
      secondsLeft: 5,
      from: fromLoc,
      to: toLoc,
      distanceKm: validDistance,
      carNames: selectedDriveCars.map((c) => c.name),
    });

    if (driveTickRef.current) clearInterval(driveTickRef.current);
    if (driveDoneRef.current) clearTimeout(driveDoneRef.current);

    driveTickRef.current = setInterval(() => {
      setDrivingProgress((prev) =>
        prev ? { ...prev, secondsLeft: Math.max(0, prev.secondsLeft - 1) } : prev
      );
    }, 1000);

    driveDoneRef.current = setTimeout(() => {
      if (driveTickRef.current) {
        clearInterval(driveTickRef.current);
        driveTickRef.current = null;
      }
      driveDoneRef.current = null;
      setDrivingProgress(null);

      const latestGarage = readUserGarage();
      const arrivalManifest: Array<{
        name: string;
        carType: string;
        purchaseId: string;
        fuelUsed: number;
        remainingFuel: number;
        tankCapacity: number;
        efficiencyKmPerLiter: number;
      }> = [];
      const damagedCars: GarageVehicle[] = [];

      const updatedGarage = latestGarage.map((car) => {
        if (!snapshotIds.includes(car.purchaseId)) return car;
        const rate = car.efficiencyKmPerLiter || 10;
        const fuelUsed = Number((validDistance / rate).toFixed(2));
        const remainingFuel = Math.max(0, Number((car.fuel - fuelUsed).toFixed(2)));

        // Independent 5% damage probability check per car
        const hitBreakdown = Math.random() < 0.05;
        const nextHealth = hitBreakdown
          ? car.healthStatus === 'Damaged'
            ? ('Extremely Damaged' as const)
            : ('Damaged' as const)
          : car.healthStatus;

        const updatedCar: GarageVehicle = {
          ...car,
          fuel: remainingFuel,
          location: toLoc,
          healthStatus: nextHealth,
        };

        arrivalManifest.push({
          name: updatedCar.name,
          carType: updatedCar.carType,
          purchaseId: updatedCar.purchaseId,
          fuelUsed,
          remainingFuel: updatedCar.fuel,
          tankCapacity: updatedCar.tankCapacity,
          efficiencyKmPerLiter: rate,
        });

        if (hitBreakdown) {
          damagedCars.push(updatedCar);
        }

        return updatedCar;
      });

      writeUserGarage(updatedGarage);

      // Send detailed Arrival Email from support@garage.com
      const arrivalEmail = buildDriveArrivalEmail({
        mode: snapshotMode,
        fromLocation: fromLoc,
        toLocation: toLoc,
        distanceKm: validDistance,
        vehicles: arrivalManifest,
        systemTime: systemTimeRef.current,
      });
      dispatchGarageEmail({
        sender: 'Garage Logistics',
        senderEmail: 'support@garage.com',
        subject: arrivalEmail.subject,
        preview: arrivalEmail.preview,
        body: arrivalEmail.body,
        htmlBody: arrivalEmail.htmlBody,
        systemTime: systemTimeRef.current,
      });

      // Send urgent breakdown alert emails for any damaged vehicle(s)
      for (const brokenCar of damagedCars) {
        const alertEmail = buildBreakdownAlertEmail({
          car: brokenCar,
          fromLocation: fromLoc,
          toLocation: toLoc,
          distanceKm: validDistance,
          systemTime: systemTimeRef.current,
        });
        dispatchGarageEmail({
          sender: 'Garage Breakdown Dispatch',
          senderEmail: 'support@garage.com',
          subject: alertEmail.subject,
          preview: alertEmail.preview,
          body: alertEmail.body,
          htmlBody: alertEmail.htmlBody,
          systemTime: systemTimeRef.current,
        });
      }

      if (damagedCars.length > 0) {
        setGarageBanner({
          type: 'warning',
          title: 'Arrived with Breakdown Alert',
          msg: `Reached ${toLoc} (${validDistance} km), but ${damagedCars
            .map((c) => c.name)
            .join(', ')} suffered damage! Check Gmail & Repair in Garage.`,
        });
        onTriggerNotification?.(
          'Urgent Breakdown Alert',
          `${damagedCars.map((c) => c.name).join(', ')} damaged on arrival at ${toLoc}.`
        );
      } else {
        setGarageBanner({
          type: 'success',
          title: 'Arrival Confirmed',
          msg: `${
            snapshotMode === 'convoy' ? 'Convoy' : arrivalManifest[0]?.name || 'Vehicle'
          } arrived safely at ${toLoc}. Arrival email sent.`,
        });
        onTriggerNotification?.(
          'Garage Dispatch',
          `Arrived at ${toLoc} (${validDistance} km). Arrival dossier sent to Gmail.`
        );
      }

      addLog?.(
        `Garage Drive (${snapshotMode}): ${fromLoc} -> ${toLoc} (${validDistance} km). Damaged units: ${damagedCars.length}.`
      );
      setDriveFrom(toLoc);
      setDriveTo('');
      setDriveDistance('');
      setActiveTab('garage');
    }, 5000);
  };

  const healthBadgeStyle = (status: GarageVehicle['healthStatus']) => {
    if (status === 'Good') {
      return 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30';
    }
    if (status === 'Damaged') {
      return 'bg-amber-500/15 text-amber-500 border-amber-500/35';
    }
    return 'bg-rose-500/15 text-rose-500 border-rose-500/35';
  };

  return (
    <div id="garage_app" className={`flex flex-col h-full ${bgPage} font-sans relative overflow-hidden select-none`}>
      {/* Header */}
      <div className={`pt-12 pb-3 px-4 border-b flex items-center justify-between shrink-0 z-10 ${bgHeader}`}>
        {activeSelectedCar && activeTab === 'garage' ? (
          <button
            id="garage_back_btn"
            type="button"
            onClick={() => {
              setSelectedCarId(null);
              setSellConfirmQuote(null);
              setCarouselIdx(0);
            }}
            className="flex items-center gap-1 text-sky-500 font-semibold text-xs min-h-[36px] cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>The Garage</span>
          </button>
        ) : (
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Warehouse className="w-4.5 h-4.5" />
            </div>
            <div className="text-left">
              <h1 className="text-sm font-black tracking-tight leading-none">The Garage</h1>
              <p className={`text-[9.5px] mt-0.5 ${subText}`}>
                {activeTab === 'garage' &&
                  `${garageCars.length} Purchased ${garageCars.length === 1 ? 'Vehicle' : 'Vehicles'}`}
                {activeTab === 'refuel' && 'Fuel Station • ₦1,200 / Liter'}
                {activeTab === 'drive' && 'Trip & Convoy Simulator'}
                {activeTab === 'settings' && 'Garage Display & Fleet'}
              </p>
            </div>
          </div>
        )}

        {activeSelectedCar && activeTab === 'garage' && (
          <span
            className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${healthBadgeStyle(
              activeSelectedCar.healthStatus
            )}`}
          >
            {activeSelectedCar.healthStatus}
          </span>
        )}
      </div>

      {/* Feedback Banner */}
      {garageBanner && !checkoutSession && (
        <div
          id="garage_status_banner"
          className={`mx-3.5 mt-3 p-3 rounded-2xl border text-left flex items-start justify-between gap-2 shrink-0 ${
            garageBanner.type === 'success'
              ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-500'
              : garageBanner.type === 'warning'
                ? 'bg-rose-500/12 border-rose-500/35 text-rose-500'
                : 'bg-amber-500/12 border-amber-500/35 text-amber-500'
          }`}
        >
          <div className="space-y-0.5">
            <p className="text-xs font-extrabold">{garageBanner.title}</p>
            <p className={`text-[10.5px] leading-snug ${isDark ? 'text-zinc-200' : 'text-zinc-700'}`}>
              {garageBanner.msg}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setGarageBanner(null)}
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {/* TAB 1: GARAGE INVENTORY & VEHICLE DETAIL */}
        {activeTab === 'garage' && (
          activeSelectedCar ? (
            (() => {
              const imgs = imageMap[activeSelectedCar.id] || [];
              const fuelPct = Math.min(
                100,
                Math.round((activeSelectedCar.fuel / activeSelectedCar.tankCapacity) * 100)
              );
              const needsRepair =
                activeSelectedCar.healthStatus === 'Damaged' ||
                activeSelectedCar.healthStatus === 'Extremely Damaged';
              const repairCostNGN = calculateRepairCostNGN(activeSelectedCar);

              return (
                <div id="garage_vehicle_detail_view" className="space-y-3.5 pb-6 text-left">
                  {/* Swipeable Image Carousel */}
                  <div className={`relative rounded-2xl overflow-hidden border ${bgCard}`}>
                    {imgs.length > 0 ? (
                      <div
                        className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none"
                        onScroll={(e) => {
                          const el = e.currentTarget;
                          if (el.clientWidth > 0) {
                            setCarouselIdx(Math.round(el.scrollLeft / el.clientWidth));
                          }
                        }}
                      >
                        {imgs.map((src, idx) => (
                          <img
                            key={idx}
                            src={src}
                            alt={`${activeSelectedCar.name} ${idx + 1}`}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-52 object-cover shrink-0 snap-center"
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="w-full h-52 flex items-center justify-center text-zinc-500">
                        <ImageIcon className="w-8 h-8 opacity-40" />
                      </div>
                    )}

                    {imgs.length > 1 && (
                      <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-black/65 text-[10px] font-bold text-white tabular-nums">
                        {carouselIdx + 1} / {imgs.length}
                      </span>
                    )}

                    {/* Delivered Overlay */}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-3 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-emerald-400 text-xs font-bold">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Delivered</span>
                      </div>
                      <span className="text-[10px] font-semibold text-zinc-200 flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-sky-400" />
                        {activeSelectedCar.location}
                      </span>
                    </div>
                  </div>

                  {/* Title & Overview */}
                  <div className={`border rounded-2xl p-3.5 space-y-2 ${bgCard}`}>
                    <div className="flex justify-between items-start gap-2">
                      <div>
                        <h2 className="text-base font-extrabold leading-snug">{activeSelectedCar.name}</h2>
                        <p className={`text-[11px] mt-0.5 ${subText}`}>
                          {activeSelectedCar.carType} • {activeSelectedCar.condition} • {activeSelectedCar.country}
                        </p>
                      </div>
                      <span className="text-xs font-black text-emerald-500 tabular-nums">
                        {formatPolancoPrice(
                          activeSelectedCar.breakdown.totalAmount,
                          activeSelectedCar.breakdown.currency
                        )}
                      </span>
                    </div>
                    <p className={`text-[11px] leading-relaxed pt-2 border-t ${isDark ? 'border-zinc-800 text-zinc-300' : 'border-zinc-100 text-zinc-600'}`}>
                      {activeSelectedCar.description}
                    </p>
                  </div>

                  {/* Telemetry Stats: Fuel, Tank, Efficiency, Location, Health */}
                  <div className={`border rounded-2xl p-3.5 space-y-3 ${bgCard}`}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold flex items-center gap-1.5">
                        <Fuel className="w-4 h-4 text-amber-500" />
                        Fuel Tank
                      </span>
                      <span className="font-mono font-bold tabular-nums">
                        {activeSelectedCar.fuel.toFixed(1)} / {activeSelectedCar.tankCapacity} L ({fuelPct}%)
                      </span>
                    </div>
                    <div className={`w-full h-2.5 rounded-full overflow-hidden ${isDark ? 'bg-zinc-800' : 'bg-zinc-200'}`}>
                      <div
                        className={`h-full rounded-full transition-all ${
                          fuelPct <= 15 ? 'bg-rose-500' : fuelPct <= 45 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${fuelPct}%` }}
                      />
                    </div>

                    <div className={`grid grid-cols-2 gap-2.5 pt-2 border-t text-xs ${isDark ? 'border-zinc-800' : 'border-zinc-100'}`}>
                      <div>
                        <p className={`text-[10px] ${subText}`}>Current Location</p>
                        <p className="font-bold truncate">{activeSelectedCar.location}</p>
                      </div>
                      <div>
                        <p className={`text-[10px] ${subText}`}>Fuel Economy</p>
                        <p className="font-bold font-mono">{activeSelectedCar.efficiencyKmPerLiter} km / L</p>
                      </div>
                      <div>
                        <p className={`text-[10px] ${subText}`}>Health Status</p>
                        <p className="font-bold">{activeSelectedCar.healthStatus}</p>
                      </div>
                      <div>
                        <p className={`text-[10px] ${subText}`}>Order Ref</p>
                        <p className="font-mono font-bold">{activeSelectedCar.purchaseId}</p>
                      </div>
                    </div>
                  </div>

                  {/* Repair Action (visible only when Damaged or Extremely Damaged) */}
                  {needsRepair && (
                    <div className="p-3.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 space-y-2.5">
                      <div className="flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-xs font-extrabold text-rose-500">
                            Vehicle Needs Mechanical Repair
                          </p>
                          <p className={`text-[10.5px] leading-snug mt-0.5 ${isDark ? 'text-zinc-300' : 'text-zinc-700'}`}>
                            Garage Mechanics fee ({activeSelectedCar.condition === 'Brand New' ? '20%' : '30%'} of base price):{' '}
                            <strong>{formatPolancoPrice(repairCostNGN, 'NGN')}</strong>
                          </p>
                        </div>
                      </div>
                      <button
                        id="garage_repair_vehicle_btn"
                        type="button"
                        onClick={() => handleInitiateRepair(activeSelectedCar)}
                        className="w-full min-h-[44px] rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.98] transition"
                      >
                        <Wrench className="w-4 h-4" />
                        <span>Repair Vehicle • {formatPolancoPrice(repairCostNGN, 'NGN')}</span>
                      </button>
                    </div>
                  )}

                  {/* Quick Actions: Refuel / Drive / Sell */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setRefuelSelectedIds([activeSelectedCar.purchaseId]);
                        const space = Math.max(
                          0,
                          Number((activeSelectedCar.tankCapacity - activeSelectedCar.fuel).toFixed(2))
                        );
                        setRefuelLitersById((prev) => ({
                          ...prev,
                          [activeSelectedCar.purchaseId]: prev[activeSelectedCar.purchaseId] ?? Math.round(space),
                        }));
                        setActiveTab('refuel');
                      }}
                      className="min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Fuel className="w-4 h-4" />
                      <span>Refuel Car</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDriveMode('solo');
                        setDriveSelectedIds([activeSelectedCar.purchaseId]);
                        setDriveFrom(activeSelectedCar.location || 'Garage');
                        setActiveTab('drive');
                      }}
                      className="min-h-[44px] rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-extrabold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Navigation className="w-4 h-4" />
                      <span>Drive Car</span>
                    </button>
                  </div>

                  {/* Sell Vehicle Section */}
                  {sellConfirmQuote && sellConfirmQuote.purchaseId === activeSelectedCar.purchaseId ? (
                    <div
                      id="garage_sell_confirm_card"
                      className={`p-3.5 rounded-2xl border border-emerald-500/40 space-y-2.5 ${
                        isDark ? 'bg-zinc-900' : 'bg-emerald-50/70'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-emerald-500">
                          Confirm Buyback Offer
                        </span>
                        <span className={`text-[10px] font-semibold ${subText}`}>
                          -{sellConfirmQuote.dropPct}% ({activeSelectedCar.healthStatus})
                        </span>
                      </div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className={subText}>Original Value (NGN)</span>
                          <span className="font-mono font-semibold">
                            {formatPolancoPrice(sellConfirmQuote.originalNGN, 'NGN')}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-bold">MoniPay Payout</span>
                          <span className="font-mono font-black text-emerald-500 text-sm">
                            {formatPolancoPrice(sellConfirmQuote.resaleNGN, 'NGN')}
                          </span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setSellConfirmQuote(null)}
                          className={`min-h-[40px] rounded-xl border text-xs font-bold cursor-pointer ${
                            isDark ? 'border-zinc-700 text-zinc-300' : 'border-zinc-300 text-zinc-700'
                          }`}
                        >
                          Cancel
                        </button>
                        <button
                          id="garage_confirm_sell_btn"
                          type="button"
                          onClick={handleConfirmSell}
                          className="min-h-[40px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-black cursor-pointer"
                        >
                          Confirm Sale
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      id="garage_sell_vehicle_btn"
                      type="button"
                      onClick={() => handleInitiateSell(activeSelectedCar)}
                      className={`w-full min-h-[44px] rounded-2xl border font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition ${
                        isDark
                          ? 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-emerald-400'
                          : 'border-zinc-300 bg-white hover:bg-zinc-50 text-emerald-700'
                      }`}
                    >
                      <Banknote className="w-4 h-4" />
                      <span>Sell Vehicle (Instant MoniPay Payout)</span>
                    </button>
                  )}
                </div>
              );
            })()
          ) : garageCars.length === 0 ? (
            <div className={`border rounded-3xl p-8 text-center space-y-2.5 mt-4 ${bgCard}`}>
              <Warehouse className="w-10 h-10 mx-auto text-sky-500/70" />
              <h2 className="text-sm font-bold">Your Garage is Empty</h2>
              <p className={`text-xs leading-relaxed ${subText}`}>
                Vehicles purchased from <strong>Polanco Motors</strong> will appear here with real-time delivery tracking, fuel management, and driving trips.
              </p>
            </div>
          ) : (
            <div id="garage_cars_list" className="space-y-3 pb-4">
              {garageCars.map((car) => {
                const thumb = imageMap[car.id]?.[0];
                const targetTs = getStrictDeliveryTimestamp(car);
                const timeRemaining = targetTs - nowMs;
                const isDelivered = timeRemaining <= 0;
                const fuelPct = Math.min(100, Math.round((car.fuel / car.tankCapacity) * 100));

                return (
                  <div
                    key={car.purchaseId}
                    id={`garage_car_card_${car.purchaseId}`}
                    onClick={() => {
                      if (isDelivered) {
                        setSelectedCarId(car.purchaseId);
                        setSellConfirmQuote(null);
                        setCarouselIdx(0);
                      } else {
                        setTransitNoticeId(car.purchaseId);
                        setTimeout(() => {
                          setTransitNoticeId((prev) => (prev === car.purchaseId ? null : prev));
                        }, 2200);
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (isDelivered) {
                          setSelectedCarId(car.purchaseId);
                          setSellConfirmQuote(null);
                        }
                      }
                    }}
                    className={`w-full rounded-2xl border overflow-hidden text-left shadow-sm transition-transform feed-card-opt ${bgCard} ${
                      isDelivered ? 'active:scale-[0.99] cursor-pointer' : 'cursor-not-allowed'
                    }`}
                  >
                    <div className="relative w-full h-44 bg-zinc-950">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={car.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-zinc-600">
                          <ImageIcon className="w-8 h-8 opacity-40" />
                        </div>
                      )}

                      {/* Dark Tint Overlay when getSimulatedTime() < deliveryTimestamp */}
                      {!isDelivered && (
                        <div
                          id={`garage_countdown_${car.purchaseId}`}
                          className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center p-4 text-center"
                        >
                          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-widest mb-2">
                            <Clock className="w-3.5 h-3.5 animate-pulse" />
                            <span>In Transit</span>
                          </div>
                          <GarageDeliveryCountdown
                            deliveryTimestamp={targetTs}
                            onDelivered={() => setNowMs(getSimulatedTime())}
                          />
                          <p className="text-[10px] text-zinc-300 mt-1 flex items-center gap-1">
                            <Lock className="w-3 h-3 text-zinc-400" />
                            <span>
                              {car.country === 'Abroad'
                                ? '72-Hour Foreign Dispatch'
                                : '24-Hour Local Dispatch'}
                            </span>
                          </p>
                          {transitNoticeId === car.purchaseId && (
                            <p className="mt-2 px-2.5 py-1 rounded-lg bg-black/80 border border-white/15 text-[9.5px] font-semibold text-amber-200">
                              Available in Garage once delivery countdown completes
                            </p>
                          )}
                        </div>
                      )}

                      {/* Top Origin Tag */}
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-black/80 text-[10px] font-bold text-white flex items-center gap-1 z-10">
                        {car.country === 'Abroad' ? (
                          <Globe className="w-3 h-3 text-sky-400" />
                        ) : (
                          <MapPin className="w-3 h-3 text-emerald-400" />
                        )}
                        {car.country === 'Abroad' ? 'Foreign Import' : 'Local Dispatch'}
                      </span>

                      {isDelivered && (
                        <span
                          className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full border text-[10px] font-extrabold z-10 ${
                            car.healthStatus === 'Good'
                              ? 'bg-emerald-950/90 text-emerald-300 border-emerald-400/40'
                              : car.healthStatus === 'Damaged'
                                ? 'bg-amber-950/90 text-amber-300 border-amber-400/50'
                                : 'bg-rose-950/90 text-rose-300 border-rose-400/50'
                          }`}
                        >
                          {car.healthStatus}
                        </span>
                      )}

                      {isDelivered && (
                        <div
                          id={`garage_delivered_badge_${car.purchaseId}`}
                          className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-3 py-2.5 flex items-center justify-between"
                        >
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-400 text-[11px] font-extrabold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Delivered</span>
                          </span>
                          <span className="text-[10px] font-semibold text-zinc-200 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-sky-400" />
                            {car.location}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Card Footer */}
                    <div className="p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-xs font-extrabold truncate">{car.name}</h3>
                          <p className={`text-[10px] mt-0.5 ${subText}`}>
                            {isDelivered ? 'Delivered' : 'In Transit'} • {car.carType} • {car.purchaseId}
                          </p>
                        </div>
                        <span className="text-xs font-black text-emerald-500 tabular-nums shrink-0">
                          {formatPolancoPrice(car.breakdown.totalAmount, car.breakdown.currency)}
                        </span>
                      </div>

                      {isDelivered && (
                        <div className="flex items-center gap-2 text-[10px]">
                          <Fuel className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-zinc-800' : 'bg-zinc-200'}`}>
                            <div
                              className={`h-full rounded-full ${
                                fuelPct <= 15 ? 'bg-rose-500' : 'bg-amber-500'
                              }`}
                              style={{ width: `${fuelPct}%` }}
                            />
                          </div>
                          <span className="font-mono font-bold tabular-nums">
                            {car.fuel.toFixed(1)}/{car.tankCapacity}L
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {/* TAB 2: REFUEL SYSTEM */}
        {activeTab === 'refuel' && (
          <div id="garage_refuel_tab" className="space-y-3.5 pb-6 text-left">
            {refuelError && (
              <div className="p-3 rounded-2xl bg-rose-500/12 border border-rose-500/35 text-rose-500 text-xs font-semibold">
                {refuelError}
              </div>
            )}

            {deliveredCars.length === 0 ? (
              <div className={`p-7 rounded-3xl border text-center space-y-2 ${bgCard}`}>
                <Fuel className="w-9 h-9 mx-auto text-amber-500/70" />
                <h2 className="text-sm font-bold">No Delivered Vehicles Ready</h2>
                <p className={`text-xs ${subText}`}>
                  Wait for vehicles in transit to arrive in The Garage before refueling.
                </p>
              </div>
            ) : (
              <>
                <div className={`p-3.5 rounded-2xl border ${bgCard} flex items-center justify-between`}>
                  <div>
                    <p className="text-xs font-bold">Multi-Vehicle Refuel</p>
                    <p className={`text-[10.5px] ${subText}`}>
                      Select cars &amp; set liters (₦1,200 / Liter)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (refuelSelectedIds.length === deliveredCars.length) {
                        setRefuelSelectedIds([]);
                      } else {
                        setRefuelSelectedIds(deliveredCars.map((c) => c.purchaseId));
                      }
                    }}
                    className="text-[11px] font-bold text-sky-500 cursor-pointer"
                  >
                    {refuelSelectedIds.length === deliveredCars.length ? 'Clear All' : 'Select All'}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {deliveredCars.map((car) => {
                    const checked = refuelSelectedIds.includes(car.purchaseId);
                    const maxAddable = Math.max(0, Number((car.tankCapacity - car.fuel).toFixed(2)));
                    const litersVal = refuelLitersById[car.purchaseId] ?? 0;

                    return (
                      <div
                        key={car.purchaseId}
                        id={`garage_refuel_car_${car.purchaseId}`}
                        className={`p-3.5 rounded-2xl border space-y-3 transition ${bgCard} ${
                          checked ? 'ring-2 ring-amber-500/70' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleRefuelSelect(car)}
                            className="flex items-center gap-2.5 min-w-0 text-left flex-1 cursor-pointer"
                          >
                            <span
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                                checked
                                  ? 'bg-amber-500 border-amber-500 text-zinc-950'
                                  : isDark
                                    ? 'border-zinc-700'
                                    : 'border-zinc-300'
                              }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-extrabold truncate">{car.name}</p>
                              <p className={`text-[10px] font-mono ${subText}`}>
                                Tank: {car.fuel.toFixed(1)} / {car.tankCapacity} L ({maxAddable.toFixed(1)}L space)
                              </p>
                            </div>
                          </button>

                          <button
                            id={`garage_refuel_max_${car.purchaseId}`}
                            type="button"
                            disabled={maxAddable <= 0}
                            onClick={() => {
                              if (!checked) {
                                setRefuelSelectedIds((prev) =>
                                  prev.includes(car.purchaseId) ? prev : [...prev, car.purchaseId]
                                );
                              }
                              setCarRefuelLiters(car, maxAddable);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-500 font-black text-[10px] uppercase disabled:opacity-40 cursor-pointer shrink-0"
                          >
                            Max
                          </button>
                        </div>

                        {checked && (
                          <div className="space-y-2 pt-1 border-t border-zinc-500/15">
                            <div className="flex items-center gap-2.5">
                              <input
                                type="range"
                                min={0}
                                max={maxAddable}
                                step={1}
                                value={Math.min(maxAddable, litersVal)}
                                onChange={(e) => setCarRefuelLiters(car, parseFloat(e.target.value))}
                                className="flex-1 accent-amber-500 cursor-pointer"
                              />
                              <input
                                id={`garage_refuel_input_${car.purchaseId}`}
                                type="number"
                                min={0}
                                max={maxAddable}
                                step="any"
                                value={litersVal || ''}
                                onChange={(e) => setCarRefuelLiters(car, parseFloat(e.target.value))}
                                placeholder="0"
                                className={`w-20 rounded-xl px-2.5 py-1.5 text-xs font-mono font-bold border text-right ${inputStyle}`}
                              />
                              <span className={`text-[10.5px] font-bold ${subText}`}>L</span>
                            </div>
                            <div className="flex justify-between text-[10.5px]">
                              <span className={subText}>Subtotal</span>
                              <span className="font-mono font-bold text-emerald-500">
                                {formatPolancoPrice(
                                  Math.round(litersVal * FUEL_PRICE_PER_LITER_NGN),
                                  'NGN'
                                )}
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Refuel Checkout Summary & Pay Button */}
                <div className={`p-4 rounded-2xl border space-y-3 ${bgCard}`}>
                  <div className="flex justify-between items-center text-xs">
                    <span className={subText}>Total Liters Selected</span>
                    <span className="font-mono font-bold">{totalRefuelLiters} L</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold">Total Cost (₦1,200/L)</span>
                    <span className="text-base font-black text-amber-500 font-mono">
                      {formatPolancoPrice(totalRefuelCostNGN, 'NGN')}
                    </span>
                  </div>
                  <button
                    id="garage_refuel_pay_btn"
                    type="button"
                    onClick={handlePayRefuel}
                    className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-zinc-950 font-black text-xs uppercase tracking-wider cursor-pointer shadow-md active:scale-[0.98] transition"
                  >
                    Pay {formatPolancoPrice(totalRefuelCostNGN, 'NGN')}
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: DRIVE & CONVOY SYSTEM */}
        {activeTab === 'drive' && (
          <div id="garage_drive_tab" className="space-y-3.5 pb-6 text-left">
            {/* One Drive vs Convoy Toggle */}
            <div
              className={`grid grid-cols-2 gap-1.5 p-1 rounded-2xl border ${
                isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-zinc-200/70 border-zinc-200'
              }`}
            >
              <button
                id="garage_drive_mode_solo"
                type="button"
                onClick={() => {
                  setDriveMode('solo');
                  setDriveError(null);
                  setDriveSelectedIds((prev) => (prev.length > 0 ? [prev[0]] : []));
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  driveMode === 'solo'
                    ? 'bg-sky-500 text-white shadow-sm'
                    : subText
                }`}
              >
                <Car className="w-3.5 h-3.5" />
                <span>One Drive</span>
              </button>
              <button
                id="garage_drive_mode_convoy"
                type="button"
                onClick={() => {
                  setDriveMode('convoy');
                  setDriveError(null);
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                  driveMode === 'convoy'
                    ? 'bg-sky-500 text-white shadow-sm'
                    : subText
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Convoy</span>
              </button>
            </div>

            {driveError && (
              <div
                id="garage_drive_error"
                className="p-3 rounded-2xl bg-rose-500/12 border border-rose-500/35 text-rose-500 text-xs font-semibold leading-relaxed"
              >
                {driveError}
              </div>
            )}

            {deliveredCars.length === 0 ? (
              <div className={`p-7 rounded-3xl border text-center space-y-2 ${bgCard}`}>
                <Navigation className="w-9 h-9 mx-auto text-sky-500/70" />
                <h2 className="text-sm font-bold">No Delivered Vehicles</h2>
                <p className={`text-xs ${subText}`}>
                  Vehicles must finish transit delivery before they can be driven.
                </p>
              </div>
            ) : (
              <form onSubmit={handleStartDrive} className="space-y-3.5">
                {/* Vehicle Selection */}
                <div className={`p-3.5 rounded-2xl border space-y-2 ${bgCard}`}>
                  <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-sky-500">
                    {driveMode === 'solo'
                      ? 'Select 1 Vehicle'
                      : `Select Convoy Vehicles (${selectedDriveCars.length} Selected)`}
                  </p>
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-0.5">
                    {deliveredCars.map((car) => {
                      const active = driveSelectedIds.includes(car.purchaseId);
                      const estNeeded =
                        validDistance > 0
                          ? Number((validDistance / (car.efficiencyKmPerLiter || 10)).toFixed(2))
                          : 0;
                      const lacksFuel = estNeeded > 0 && car.fuel < estNeeded;

                      return (
                        <button
                          key={car.purchaseId}
                          type="button"
                          onClick={() => toggleDriveSelect(car)}
                          className={`w-full p-2.5 rounded-xl border flex items-center justify-between gap-2 text-left cursor-pointer transition ${
                            active
                              ? 'border-sky-500 bg-sky-500/10'
                              : isDark
                                ? 'border-zinc-800 bg-zinc-950/60'
                                : 'border-zinc-200 bg-zinc-50'
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{car.name}</p>
                            <p className={`text-[10px] font-mono ${subText}`}>
                              {car.location} • {car.fuel.toFixed(1)}L ({car.efficiencyKmPerLiter} km/L)
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            {estNeeded > 0 && (
                              <span
                                className={`text-[10px] font-mono font-bold block ${
                                  lacksFuel ? 'text-rose-500' : 'text-emerald-500'
                                }`}
                              >
                                Needs {estNeeded.toFixed(1)}L
                              </span>
                            )}
                            <span
                              className={`text-[9.5px] font-bold ${
                                active ? 'text-sky-500' : subText
                              }`}
                            >
                              {active ? 'Selected' : 'Select'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Route Inputs */}
                <div className={`p-3.5 rounded-2xl border space-y-3 ${bgCard}`}>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className={`text-[10px] font-bold uppercase block mb-1 ${subText}`}>
                        From (Location A)
                      </label>
                      <input
                        id="garage_drive_from_input"
                        type="text"
                        value={driveFrom}
                        onChange={(e) => {
                          setDriveFrom(e.target.value);
                          setDriveError(null);
                        }}
                        placeholder="e.g. Garage"
                        className={`w-full rounded-xl px-3 py-2 text-xs font-semibold border focus:outline-none focus:ring-2 focus:ring-sky-500 ${inputStyle}`}
                      />
                    </div>
                    <div>
                      <label className={`text-[10px] font-bold uppercase block mb-1 ${subText}`}>
                        To (Location B)
                      </label>
                      <input
                        id="garage_drive_to_input"
                        type="text"
                        value={driveTo}
                        onChange={(e) => {
                          setDriveTo(e.target.value);
                          setDriveError(null);
                        }}
                        placeholder="e.g. Victoria Island"
                        className={`w-full rounded-xl px-3 py-2 text-xs font-semibold border focus:outline-none focus:ring-2 focus:ring-sky-500 ${inputStyle}`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={`text-[10px] font-bold uppercase block mb-1 ${subText}`}>
                      Distance (km)
                    </label>
                    <input
                      id="garage_drive_distance_input"
                      type="number"
                      min="1"
                      step="any"
                      value={driveDistance}
                      onChange={(e) => {
                        setDriveDistance(e.target.value);
                        setDriveError(null);
                      }}
                      placeholder="e.g. 45"
                      className={`w-full rounded-xl px-3 py-2 text-xs font-mono font-bold border focus:outline-none focus:ring-2 focus:ring-sky-500 ${inputStyle}`}
                    />
                  </div>
                </div>

                <button
                  id="garage_start_drive_btn"
                  type="submit"
                  className="w-full min-h-[46px] rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white font-black text-xs uppercase tracking-wider shadow-lg cursor-pointer active:scale-[0.98] transition flex items-center justify-center gap-2"
                >
                  <Navigation className="w-4 h-4" />
                  <span>{driveMode === 'convoy' ? 'Launch Convoy Drive' : 'Start Drive'}</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* TAB 4: GARAGE SETTINGS */}
        {activeTab === 'settings' && (
          <div id="garage_settings_tab" className="space-y-4 text-left">
            {/* Light / Dark Mode Toggle */}
            <div className={`p-4 rounded-2xl border flex items-center justify-between ${bgCard}`}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
                  {isDark ? <Moon className="w-4.5 h-4.5" /> : <Sun className="w-4.5 h-4.5" />}
                </div>
                <div>
                  <p className="text-xs font-bold">Dark Mode</p>
                  <p className={`text-[10.5px] ${subText}`}>
                    {isDark ? 'Midnight Garage theme' : 'Clean Daylight theme'}
                  </p>
                </div>
              </div>
              <button
                id="garage_theme_toggle_btn"
                type="button"
                role="switch"
                aria-checked={isDark}
                onClick={handleToggleTheme}
                className={`w-12 h-7 rounded-full p-0.5 transition-colors cursor-pointer ${
                  isDark ? 'bg-sky-500' : 'bg-zinc-300'
                }`}
              >
                <span
                  className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${
                    isDark ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Fleet Overview Card */}
            <div className={`p-4 rounded-2xl border space-y-2.5 text-xs ${bgCard}`}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-sky-500">
                Fleet Diagnostics
              </p>
              <div className="flex justify-between">
                <span className={subText}>Total Vehicles</span>
                <span className="font-bold">{garageCars.length}</span>
              </div>
              <div className="flex justify-between">
                <span className={subText}>Delivered &amp; Operational</span>
                <span className="font-bold">{deliveredCars.length}</span>
              </div>
              <div className="flex justify-between">
                <span className={subText}>Needing Repair</span>
                <span className="font-bold text-rose-500">
                  {
                    deliveredCars.filter(
                      (c) => c.healthStatus === 'Damaged' || c.healthStatus === 'Extremely Damaged'
                    ).length
                  }
                </span>
              </div>
              <div className="flex justify-between">
                <span className={subText}>Total Fuel Stored</span>
                <span className="font-mono font-bold">
                  {deliveredCars.reduce((s, c) => s + c.fuel, 0).toFixed(1)} L
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Navigation: [Garage, Refuel, Drive, Settings] */}
      <div
        className={`shrink-0 border-t px-3 py-2 pb-5 flex items-center justify-around ${
          isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-white border-zinc-200'
        }`}
      >
        {[
          { id: 'garage' as const, label: 'Garage', icon: Warehouse },
          { id: 'refuel' as const, label: 'Refuel', icon: Fuel },
          { id: 'drive' as const, label: 'Drive', icon: Navigation },
          { id: 'settings' as const, label: 'Settings', icon: Settings },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`garage_nav_${tab.id}`}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-1 min-w-[58px] py-1 cursor-pointer transition ${
                active ? 'text-sky-500' : subText
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-bold">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 5-SECOND DRIVING OVERLAY */}
      {drivingProgress?.active && (
        <div
          id="garage_driving_overlay"
          className="absolute inset-0 z-50 bg-zinc-950/95 backdrop-blur-md text-white flex flex-col items-center justify-center p-6 text-center space-y-4"
        >
          <div className="w-16 h-16 rounded-2xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center animate-pulse">
            <Navigation className="w-8 h-8 text-sky-400" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-black tracking-tight">Driving...</h2>
            <p className="text-xs text-zinc-300 font-semibold">
              {drivingProgress.from} → {drivingProgress.to} ({drivingProgress.distanceKm} km)
            </p>
            <p className="text-[11px] text-zinc-400 max-w-[260px]">
              {drivingProgress.carNames.join(', ')}
            </p>
          </div>
          <div className="w-48 h-2 rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-sky-500 transition-all duration-1000"
              style={{ width: `${((5 - drivingProgress.secondsLeft) / 5) * 100}%` }}
            />
          </div>
          <span className="text-xs font-mono font-bold text-sky-400">
            Arriving in {drivingProgress.secondsLeft}s...
          </span>
        </div>
      )}

      {/* PERSISTENT FULL-SCREEN GARAGE MONIPAY CHECKOUT MODAL */}
      {checkoutSession && (
        <div
          id="garage_persistent_checkout_modal"
          className={`absolute inset-0 z-50 flex flex-col pt-11 ${
            isDark ? 'bg-zinc-950 text-zinc-100' : 'bg-zinc-100 text-zinc-900'
          }`}
        >
          <div
            className={`px-4 py-3 border-b flex items-center justify-between shrink-0 ${
              isDark ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-200'
            }`}
          >
            <div className="text-left">
              <p className="text-[10px] font-extrabold uppercase tracking-widest text-amber-500">
                {checkoutSession.sessionType === 'refuel'
                  ? 'Garage Services Checkout'
                  : 'Garage Mechanics Checkout'}
              </p>
              <h2 className="text-xs font-bold truncate max-w-[230px]">
                {checkoutSession.sessionType === 'refuel'
                  ? `Refuel (${checkoutSession.refuelItems?.length || 0} Units)`
                  : `Repair: ${checkoutSession.repairVehicle?.carName}`}
              </h2>
            </div>
            <button
              id="garage_cancel_checkout_btn"
              type="button"
              onClick={() => {
                writeGarageCheckoutSession(null);
                setCheckoutSession(null);
              }}
              className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                isDark
                  ? 'border-zinc-700 text-zinc-400 hover:text-white'
                  : 'border-zinc-300 text-zinc-600 hover:text-zinc-900'
              }`}
            >
              Cancel
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 text-left">
            {/* Itemized Service Breakdown */}
            <div className={`p-3.5 rounded-2xl border space-y-2 ${bgCard}`}>
              <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                Service Summary (NGN)
              </p>
              {checkoutSession.sessionType === 'refuel' && checkoutSession.refuelItems ? (
                <div className="space-y-1.5 text-xs">
                  {checkoutSession.refuelItems.map((it) => (
                    <div key={it.purchaseId} className="flex justify-between">
                      <span className={subText}>
                        {it.carName} ({it.liters}L)
                      </span>
                      <span className="font-mono font-semibold">
                        {formatPolancoPrice(
                          Math.round(it.liters * FUEL_PRICE_PER_LITER_NGN),
                          'NGN'
                        )}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-zinc-500/20 flex justify-between items-center">
                    <span className="font-bold">Total Due</span>
                    <span className="text-base font-black text-amber-500 font-mono">
                      {formatPolancoPrice(checkoutSession.totalAmount, 'NGN')}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className={subText}>Vehicle</span>
                    <span className="font-bold">{checkoutSession.repairVehicle?.carName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className={subText}>Damage Rate</span>
                    <span className="font-semibold">
                      {checkoutSession.repairVehicle?.condition === 'Brand New'
                        ? '20% Base (Brand New)'
                        : '30% Base (Used)'}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-zinc-500/20 flex justify-between items-center">
                    <span className="font-bold">Total Repair Fee</span>
                    <span className="text-base font-black text-rose-500 font-mono">
                      {formatPolancoPrice(checkoutSession.totalAmount, 'NGN')}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* 10-Digit MoniPay Payment Card */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-950 border border-amber-500/35 text-white space-y-3 shadow-lg">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                  Transfer Instructions
                </span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  MoniPay (NGN)
                </span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between bg-white/5 rounded-xl px-3 py-2">
                  <div>
                    <p className="text-[9.5px] text-zinc-400">Account Name</p>
                    <p className="font-bold text-white">{checkoutSession.accountName}</p>
                  </div>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>

                <div className="flex items-center justify-between bg-white/5 rounded-xl px-3 py-2">
                  <div>
                    <p className="text-[9.5px] text-zinc-400">10-Digit Account Number</p>
                    <p
                      id="garage_checkout_acct_num"
                      className="text-base font-mono font-black tracking-widest text-amber-400"
                    >
                      {checkoutSession.accountNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyText(checkoutSession.accountNumber, 'acct')}
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedField === 'acct' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedField === 'acct' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between bg-white/5 rounded-xl px-3 py-2">
                  <div>
                    <p className="text-[9.5px] text-zinc-400">Exact Amount to Send</p>
                    <p
                      id="garage_checkout_total_amt"
                      className="text-sm font-mono font-black text-emerald-400"
                    >
                      {formatPolancoPrice(checkoutSession.totalAmount, 'NGN')}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyText(String(checkoutSession.totalAmount), 'amt')}
                    className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedField === 'amt' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                    <span>{copiedField === 'amt' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1 text-[11px] text-zinc-300">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
                <span>
                  Listening for exact NGN transfer in <strong>MoniPay</strong>...
                </span>
              </div>
            </div>

            {setActiveApp && (
              <button
                id="garage_open_monipay_btn"
                type="button"
                onClick={() => setActiveApp('monipay')}
                className="w-full min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <span>Open MoniPay to Pay</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
