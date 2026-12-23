import React, { useState, useEffect } from 'react';
import {
  Car,
  CheckCircle2,
  CloudDownload,
  RefreshCw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import {
  AvailableAppCatalogUpdates,
  ICLOUD_UPDATED_EVENT,
  applyPolancoCatalogUpdate,
  applyShopitCatalogUpdate,
  getActiveICloudAccount,
  getAvailableAppStoreCatalogUpdates,
} from '../lib/icloudSystem';
import { useHardwareState } from '../lib/hardware';

interface AppStoreUpdatesViewProps {
  onTriggerNotification?: (title: string, body: string, app?: string) => void;
  addLog?: (msg: string) => void;
  setActiveApp?: (id: string | null) => void;
}

export const AppStoreUpdatesView: React.FC<AppStoreUpdatesViewProps> = ({
  onTriggerNotification,
  addLog,
  setActiveApp,
}) => {
  const [selectedSource, setSelectedSource] = useState<string>('all');
  const [updates, setUpdates] = useState<AvailableAppCatalogUpdates>({
    shopit: [],
    polanco: [],
    sourceAccounts: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [updatingApp, setUpdatingApp] = useState<'shopit' | 'polanco' | 'all' | null>(null);
  const [justUpdated, setJustUpdated] = useState<{ shopit?: number; polanco?: number }>({});

  const activeAccount = getActiveICloudAccount();
  const { isAndroid } = useHardwareState();
  const storeName = isAndroid ? 'Play Store' : 'App Store';
  const cloudName = isAndroid ? 'Google Account' : 'iCloud';

  const loadUpdates = async (sourceId = selectedSource) => {
    setIsLoading(true);
    try {
      const data = await getAvailableAppStoreCatalogUpdates(sourceId);
      setUpdates(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadUpdates(selectedSource);
  }, [selectedSource]);

  useEffect(() => {
    const onChange = () => void loadUpdates(selectedSource);
    window.addEventListener(ICLOUD_UPDATED_EVENT, onChange);
    return () => window.removeEventListener(ICLOUD_UPDATED_EVENT, onChange);
  }, [selectedSource]);

  const handleUpdateShopit = async () => {
    if (updatingApp) return;
    setUpdatingApp('shopit');
    await new Promise((r) => window.setTimeout(r, 1100));
    const count = await applyShopitCatalogUpdate(selectedSource);
    setUpdatingApp(null);
    setJustUpdated((prev) => ({ ...prev, shopit: count }));
    onTriggerNotification?.(
      storeName,
      `Shopit updated with ${count} unpurchased item${count === 1 ? '' : 's'} from ${cloudName}.`
    );
    addLog?.(`${storeName} Updates: Loaded ${count} unpurchased Shopit items into ${activeAccount.icloudName}.`);
    await loadUpdates(selectedSource);
  };

  const handleUpdatePolanco = async () => {
    if (updatingApp) return;
    setUpdatingApp('polanco');
    await new Promise((r) => window.setTimeout(r, 1100));
    const count = await applyPolancoCatalogUpdate(selectedSource);
    setUpdatingApp(null);
    setJustUpdated((prev) => ({ ...prev, polanco: count }));
    onTriggerNotification?.(
      storeName,
      `Polanco Motors updated with ${count} unpurchased vehicle${count === 1 ? '' : 's'} from ${cloudName}.`
    );
    addLog?.(`${storeName} Updates: Loaded ${count} unpurchased Polanco Motors vehicles into ${activeAccount.icloudName}.`);
    await loadUpdates(selectedSource);
  };

  const handleUpdateAll = async () => {
    if (updatingApp) return;
    setUpdatingApp('all');
    await new Promise((r) => window.setTimeout(r, 1300));
    const sCount = updates.shopit.length > 0 ? await applyShopitCatalogUpdate(selectedSource) : 0;
    const pCount = updates.polanco.length > 0 ? await applyPolancoCatalogUpdate(selectedSource) : 0;
    setUpdatingApp(null);
    setJustUpdated({ shopit: sCount, polanco: pCount });
    onTriggerNotification?.(
      storeName,
      `Updated Shopit (+${sCount}) and Polanco Motors (+${pCount}) from ${cloudName}.`
    );
    addLog?.(`${storeName} Updates: Synced Shopit (+${sCount}) and Polanco (+${pCount}).`);
    await loadUpdates(selectedSource);
  };

  const totalPending = updates.shopit.length + updates.polanco.length;

  return (
    <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 bg-zinc-50">
      {/* Header Summary */}
      <div className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 space-y-2.5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[13px] font-extrabold text-zinc-900 flex items-center gap-1.5">
              <CloudDownload className="w-4 h-4 text-blue-600" />
              {isAndroid ? 'Play Store App Updates' : 'iCloud App Updates'}
            </h3>
            <p className="text-[10px] text-zinc-500 mt-0.5 leading-snug">
              Load Shopit &amp; Polanco Motors items from another {cloudName} as unpurchased.
            </p>
          </div>
          {totalPending > 0 && (
            <button
              type="button"
              disabled={!!updatingApp}
              onClick={handleUpdateAll}
              className="px-3 py-1.5 rounded-full bg-blue-600 text-white text-[10px] font-bold shrink-0 active:scale-95 transition cursor-pointer disabled:opacity-50"
            >
              {updatingApp === 'all' ? 'Updating...' : 'Update All'}
            </button>
          )}
        </div>

        {/* Source Account Filter */}
        {updates.sourceAccounts.length > 0 && (
          <div className="pt-2 border-t border-zinc-100 flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wide shrink-0">
              Load From
            </span>
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="text-[11px] font-semibold bg-zinc-100 border border-zinc-200 rounded-lg px-2 py-1 text-zinc-800 outline-none max-w-[180px]"
            >
              <option value="all">All Other {cloudName}s</option>
              {updates.sourceAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="py-10 flex flex-col items-center justify-center text-zinc-400 gap-2">
          <RefreshCw className="w-5 h-5 animate-spin text-blue-500" />
          <span className="text-[11px] font-medium">Checking {isAndroid ? 'Play Store' : 'iCloud'} app catalogs...</span>
        </div>
      ) : (
        <div className="space-y-3">
          {/* SHOPIT UPDATE CARD */}
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-xs shrink-0">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[13px] font-extrabold text-zinc-900 leading-tight">Shopit</h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5">
                    {updates.shopit.length > 0
                      ? `${updates.shopit.length} item${updates.shopit.length === 1 ? '' : 's'} ready from other ${cloudName}`
                      : 'Up to date'}
                  </p>
                </div>
              </div>

              {updates.shopit.length > 0 ? (
                <button
                  type="button"
                  disabled={!!updatingApp}
                  onClick={handleUpdateShopit}
                  className="px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 text-[10px] font-extrabold tracking-wide uppercase active:scale-95 transition cursor-pointer shrink-0 flex items-center gap-1"
                >
                  {updatingApp === 'shopit' || updatingApp === 'all' ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin" /> Syncing
                    </>
                  ) : (
                    'UPDATE'
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveApp?.('shopit')}
                  className="px-3.5 py-1.5 rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200 text-[10px] font-extrabold tracking-wide uppercase cursor-pointer shrink-0"
                >
                  OPEN
                </button>
              )}
            </div>

            {updates.shopit.length > 0 ? (
              <div className="bg-zinc-50 rounded-xl p-2.5 border border-zinc-100 space-y-1.5">
                <p className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-emerald-500" /> What&apos;s New (Restored Unpurchased)
                </p>
                <div className="space-y-1">
                  {updates.shopit.slice(0, 4).map((entry) => (
                    <div
                      key={`${entry.sourceAccountId}_${entry.product.id}`}
                      className="flex items-center justify-between text-[11px] text-zinc-700"
                    >
                      <span className="font-semibold truncate pr-2">{entry.product.name}</span>
                      <span className="text-[9.5px] text-emerald-600 font-bold shrink-0">
                        From {entry.sourceAccountName}
                      </span>
                    </div>
                  ))}
                  {updates.shopit.length > 4 && (
                    <p className="text-[10px] text-zinc-400 font-medium">
                      +{updates.shopit.length - 4} more products...
                    </p>
                  )}
                </div>
              </div>
            ) : justUpdated.shopit && justUpdated.shopit > 0 ? (
              <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-emerald-600 bg-emerald-50 rounded-xl px-2.5 py-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                Loaded {justUpdated.shopit} item{justUpdated.shopit === 1 ? '' : 's'} into Shopit as unpurchased!
              </div>
            ) : (
              <p className="text-[10px] text-zinc-400">
                Items created or bought in another {cloudName} appear here to load unpurchased into Shopit.
              </p>
            )}
          </div>

          {/* POLANCO MOTORS UPDATE CARD */}
          <div className="bg-white rounded-2xl border border-zinc-200/80 p-3.5 space-y-2.5 shadow-2xs">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-xs shrink-0">
                  <Car className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[13px] font-extrabold text-zinc-900 leading-tight">
                    Polanco Motors
                  </h4>
                  <p className="text-[10px] text-zinc-500 mt-0.5">
                    {updates.polanco.length > 0
                      ? `${updates.polanco.length} vehicle${updates.polanco.length === 1 ? '' : 's'} ready from other ${cloudName}`
                      : 'Up to date'}
                  </p>
                </div>
              </div>

              {updates.polanco.length > 0 ? (
                <button
                  type="button"
                  disabled={!!updatingApp}
                  onClick={handleUpdatePolanco}
                  className="px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 text-[10px] font-extrabold tracking-wide uppercase active:scale-95 transition cursor-pointer shrink-0 flex items-center gap-1"
                >
                  {updatingApp === 'polanco' || updatingApp === 'all' ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin" /> Syncing
                    </>
                  ) : (
                    'UPDATE'
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setActiveApp?.('polanco')}
                  className="px-3.5 py-1.5 rounded-full bg-zinc-100 text-zinc-700 hover:bg-zinc-200 text-[10px] font-extrabold tracking-wide uppercase cursor-pointer shrink-0"
                >
                  OPEN
                </button>
              )}
            </div>

            {updates.polanco.length > 0 ? (
              <div className="bg-zinc-50 rounded-xl p-2.5 border border-zinc-100 space-y-1.5">
                <p className="text-[9.5px] font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-500" /> Showroom Vehicles (Restored Unpurchased)
                </p>
                <div className="space-y-1">
                  {updates.polanco.slice(0, 4).map((entry) => (
                    <div
                      key={`${entry.sourceAccountId}_${entry.vehicle.id}`}
                      className="flex items-center justify-between text-[11px] text-zinc-700"
                    >
                      <span className="font-semibold truncate pr-2">{entry.vehicle.name}</span>
                      <span className="text-[9.5px] text-amber-600 font-bold shrink-0">
                        From {entry.sourceAccountName}
                      </span>
                    </div>
                  ))}
                  {updates.polanco.length > 4 && (
                    <p className="text-[10px] text-zinc-400 font-medium">
                      +{updates.polanco.length - 4} more vehicles...
                    </p>
                  )}
                </div>
              </div>
            ) : justUpdated.polanco && justUpdated.polanco > 0 ? (
              <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-emerald-600 bg-emerald-50 rounded-xl px-2.5 py-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                Loaded {justUpdated.polanco} vehicle{justUpdated.polanco === 1 ? '' : 's'} into Polanco Motors unpurchased!
              </div>
            ) : (
              <p className="text-[10px] text-zinc-400">
                Vehicles listed or purchased in another {cloudName} appear here as unpurchased showroom cars.
              </p>
            )}
          </div>
        </div>
      )}

      <p className="text-center text-[9.5px] text-zinc-400 py-1">
        Signed in as {activeAccount.icloudName} ({activeAccount.icloudEmail})
      </p>
    </div>
  );
};
