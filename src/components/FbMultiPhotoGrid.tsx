import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  getCachedFacebookMedia,
  getFacebookChatMedia,
  getFacebookPostMedia,
} from '../lib/facebookDb';

interface FbMultiPhotoGridProps {
  mediaKeys: string[];
  source: 'post' | 'chat';
  variant?: 'post' | 'chat';
  rounded?: boolean;
}

export const FbMultiPhotoGrid: React.FC<FbMultiPhotoGridProps> = ({
  mediaKeys,
  source,
  variant = 'post',
  rounded = false,
}) => {
  const cleanKeys = useMemo(
    () => mediaKeys.filter((k) => typeof k === 'string' && k.length > 0),
    [mediaKeys]
  );

  const [resolvedMap, setResolvedMap] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const k of cleanKeys) {
      const cached = getCachedFacebookMedia(source, k);
      if (cached) initial[k] = cached;
    }
    return initial;
  });

  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const missing = cleanKeys.filter((k) => !resolvedMap[k]);
    if (missing.length === 0) return;

    const loader = source === 'chat' ? getFacebookChatMedia : getFacebookPostMedia;
    void Promise.all(
      missing.map(async (k) => {
        const url = await loader(k);
        return [k, url] as const;
      })
    ).then((pairs) => {
      if (!active) return;
      const updates: Record<string, string> = {};
      for (const [k, url] of pairs) {
        if (url) updates[k] = url;
      }
      if (Object.keys(updates).length > 0) {
        setResolvedMap((prev) => ({ ...prev, ...updates }));
      }
    });

    return () => {
      active = false;
    };
  }, [cleanKeys.join('|'), source]);

  const photos = useMemo(
    () => cleanKeys.map((k) => resolvedMap[k]).filter((u): u is string => Boolean(u)),
    [cleanKeys, resolvedMap]
  );

  if (photos.length === 0) return null;

  const isChat = variant === 'chat';
  const count = photos.length;
  const wrapRadius = isChat ? 'rounded-2xl overflow-hidden' : rounded ? 'rounded-xl overflow-hidden' : 'overflow-hidden';

  const openAt = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setLightboxIdx(idx);
  };

  return (
    <>
      <div className={`${wrapRadius} ${isChat ? 'w-full min-w-[180px] max-w-[235px]' : 'w-full'} bg-black/5`}>
        {count === 1 && (
          <button
            type="button"
            onClick={(e) => openAt(0, e)}
            className="block w-full cursor-pointer focus:outline-none"
          >
            <img
              src={photos[0]}
              alt="Photo 1"
              className={`w-full object-cover bg-black/10 ${
                isChat ? 'max-h-[220px] min-h-[120px]' : 'max-h-[340px]'
              }`}
            />
          </button>
        )}

        {count === 2 && (
          <div className="grid grid-cols-2 gap-0.5">
            {photos.map((src, idx) => (
              <button
                key={idx}
                type="button"
                onClick={(e) => openAt(idx, e)}
                className={`block w-full overflow-hidden cursor-pointer ${
                  isChat ? 'h-[130px]' : 'h-[205px]'
                }`}
              >
                <img src={src} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {count === 3 && (
          <div className="grid grid-cols-2 gap-0.5">
            <button
              type="button"
              onClick={(e) => openAt(0, e)}
              className={`col-span-2 block w-full overflow-hidden cursor-pointer ${
                isChat ? 'h-[125px]' : 'h-[195px]'
              }`}
            >
              <img src={photos[0]} alt="Photo 1" className="w-full h-full object-cover" />
            </button>
            {photos.slice(1, 3).map((src, i) => (
              <button
                key={i + 1}
                type="button"
                onClick={(e) => openAt(i + 1, e)}
                className={`block w-full overflow-hidden cursor-pointer ${
                  isChat ? 'h-[95px]' : 'h-[140px]'
                }`}
              >
                <img src={src} alt={`Photo ${i + 2}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}

        {count >= 4 && (
          <div className="grid grid-cols-2 gap-0.5">
            {photos.slice(0, 4).map((src, idx) => {
              const remaining = count - 4;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => openAt(idx, e)}
                  className={`relative block w-full overflow-hidden cursor-pointer ${
                    isChat ? 'h-[100px]' : 'h-[155px]'
                  }`}
                >
                  <img src={src} alt={`Photo ${idx + 1}`} className="w-full h-full object-cover" />
                  {idx === 3 && remaining > 0 && (
                    <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                      <span className="text-white font-extrabold text-[20px] tracking-tight">
                        +{remaining}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Full-screen Multi-Photo Lightbox */}
      {lightboxIdx !== null && photos[lightboxIdx] && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setLightboxIdx(null);
          }}
          className="fixed inset-0 z-[120] bg-black/95 flex flex-col items-center justify-center p-4"
        >
          <div
            className="w-full max-w-md flex items-center justify-between text-white mb-3 px-1"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="text-xs font-bold bg-white/15 px-2.5 py-1 rounded-full">
              {lightboxIdx + 1} / {photos.length}
            </span>
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              aria-label="Close photo viewer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="relative w-full max-w-md flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {photos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx((cur) =>
                    cur === null ? 0 : (cur - 1 + photos.length) % photos.length
                  )
                }
                className="absolute left-1 z-10 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <img
              src={photos[lightboxIdx]}
              alt={`Photo ${lightboxIdx + 1}`}
              className="max-h-[72vh] max-w-full rounded-xl object-contain"
            />

            {photos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIdx((cur) => (cur === null ? 0 : (cur + 1) % photos.length))
                }
                className="absolute right-1 z-10 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
                aria-label="Next photo"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>

          {photos.length > 1 && (
            <div
              className="flex items-center gap-1.5 mt-4 overflow-x-auto max-w-md px-2"
              onClick={(e) => e.stopPropagation()}
            >
              {photos.map((thumb, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className={`w-11 h-11 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer transition ${
                    idx === lightboxIdx ? 'border-[#1877F2] scale-105' : 'border-white/20 opacity-60'
                  }`}
                >
                  <img src={thumb} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
};
