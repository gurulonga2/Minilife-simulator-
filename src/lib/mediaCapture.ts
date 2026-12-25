import { domToCanvas } from 'modern-screenshot';
import html2canvas from 'html2canvas-pro';

const TRANSPARENT_1PX_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

// Strict module-level concurrency lock so rapid triggers never stack overlapping captures
let isCapturing = false;

export function isScreenshotCapturing(): boolean {
  return isCapturing;
}

/**
 * Synthesizes a realistic camera shutter sound using Web Audio API.
 * Strictly respects the global device mute flag (`ios_is_muted`).
 */
export function playCameraShutterSound(volumePercent = 80): void {
  const isMuted = localStorage.getItem('ios_is_muted') === 'true';
  if (isMuted) return;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const masterGain = ctx.createGain();
    const vol = Math.max(0.05, Math.min(1, volumePercent / 100));
    masterGain.gain.value = vol * 0.45;
    masterGain.connect(ctx.destination);

    const triggerClick = (startOffset: number, freq: number, duration: number, amp: number) => {
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        const decay = Math.pow(1 - i / bufferSize, 3.2);
        data[i] = (Math.random() * 2 - 1) * decay;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      filter.Q.value = 1.4;

      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(amp, ctx.currentTime + startOffset);
      clickGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + startOffset + duration);

      noise.connect(filter);
      filter.connect(clickGain);
      clickGain.connect(masterGain);

      noise.start(ctx.currentTime + startOffset);
      noise.stop(ctx.currentTime + startOffset + duration);
    };

    // Crisp two-stage mechanical leaf shutter click
    triggerClick(0, 2600, 0.038, 0.95);
    triggerClick(0.048, 1900, 0.045, 0.7);

    setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 350);
  } catch {
    // Ignore audio playback errors if blocked by browser autoplay policy
  }
}

export interface CaptureScreenshotOptions {
  ignoreControlCenter?: boolean;
  ignoreDynamicIsland?: boolean;
  scale?: number;
  jpegQuality?: number;
}

function shouldIncludeCaptureNode(
  node: Node,
  ignoreControlCenter = false,
  ignoreDynamicIsland = false
): boolean {
  if (node instanceof HTMLElement) {
    if (
      node.dataset?.captureIgnore === 'true' ||
      node.dataset?.html2canvasIgnore === 'true' ||
      node.dataset?.capPrune === 'true'
    ) {
      return false;
    }
    if (
      node.id === 'background_apps_engine' ||
      node.classList.contains('hidden') ||
      node.style.display === 'none'
    ) {
      return false;
    }
    if (ignoreControlCenter && node.id === 'control_center_overlay') {
      return false;
    }
    if (
      ignoreDynamicIsland &&
      (node.id === 'dynamic_island_container' || node.id === 'dynamic_island')
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Releases canvas backing memory immediately to prevent GPU/RAM leaks across repeated captures.
 */
function releaseCanvasMemory(canvas: HTMLCanvasElement | null | undefined): void {
  if (!canvas) return;
  try {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    canvas.width = 0;
    canvas.height = 0;
  } catch {
    // ignore cleanup failures
  }
}

/**
 * Sweeps any orphaned hidden capture containers or iframes left behind by DOM capture libraries.
 */
function cleanupOrphanedCaptureNodes(): void {
  try {
    const selectors = [
      '.html2canvas-container',
      'iframe.html2canvas-container',
      '[data-domtoimage-clone]',
    ];
    selectors.forEach((selector) => {
      document.querySelectorAll(selector).forEach((node) => {
        if (node.parentNode) {
          node.parentNode.removeChild(node);
        }
      });
    });
  } catch {
    // ignore DOM cleanup failures
  }
}

function canvasToCompressedJpegBlob(canvas: HTMLCanvasElement, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Failed to encode screenshot canvas to JPEG Blob.'));
        }
      },
      'image/jpeg',
      quality
    );
  });
}

export interface CapturedScreenshotResult {
  blob: Blob;
  width: number;
  height: number;
}

// Bounded in-memory cache of external image failures/inlines so repeated screenshots stay instant
const failedExternalUrls = new Set<string>();
const MAX_FAILED_URL_CACHE = 80;

interface StickyPinnedInfo {
  stickyId: string;
  top: number;
  left: number;
  width: number;
  height: number;
}

interface CapturedScrollRecord {
  id: string;
  mode: 'anchor-shift' | 'native-scroll';
  scrollTop: number;
  scrollLeft: number;
  lockedHeight: number;
  lockedWidth: number;
  anchorMarginTop: number;
  isFlexCol: boolean;
  needsRelativePos: boolean;
  stickyChildren: StickyPinnedInfo[];
}

interface PreparedCaptureViewport {
  records: CapturedScrollRecord[];
  cleanup: () => void;
}

function hasNonWhitespaceDirectTextNode(el: HTMLElement): boolean {
  for (let i = 0; i < el.childNodes.length; i++) {
    const child = el.childNodes[i];
    if (child.nodeType === Node.TEXT_NODE && (child.textContent || '').trim().length > 0) {
      return true;
    }
  }
  return false;
}

/**
 * Measures every visible scrollable container inside `rootEl` BEFORE cloning:
 * 1. Tags off-screen direct children inside vertical scrollable lists (`data-cap-prune="true"`)
 *    so massive lists (e.g. 1,114 WhatsApp group members or long chats) never stall/timeout cloning.
 * 2. Computes exact sub-pixel `anchorMarginTop` from live `getBoundingClientRect()` so scrolled
 *    chats, modals, and feeds always render at their exact scrolled viewport position in BOTH
 *    `html2canvas-pro` and `modern-screenshot` (immune to iframe stylesheet scroll-reset bugs).
 * 3. Returns a guaranteed `cleanup()` callback that removes all temporary `data-cap-*` attributes.
 */
function prepareCaptureViewport(
  rootEl: HTMLElement,
  ignoreControlCenter = false,
  ignoreDynamicIsland = false
): PreparedCaptureViewport {
  const records: CapturedScrollRecord[] = [];
  const taggedAttrs: Array<{ el: HTMLElement; attr: string }> = [];

  const tag = (el: HTMLElement, attr: string, val: string) => {
    el.setAttribute(attr, val);
    taggedAttrs.push({ el, attr });
  };

  let scrollSeq = 0;
  let stickySeq = 0;
  const rootRect = rootEl.getBoundingClientRect();
  const VIEWPORT_BUFFER_PX = 100;

  const walk = (node: HTMLElement) => {
    if (!shouldIncludeCaptureNode(node, ignoreControlCenter, ignoreDynamicIsland)) return;

    const cs = window.getComputedStyle(node);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;

    const rect = node.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    // Skip subtrees completely outside the visible phone screen
    if (
      rect.bottom < rootRect.top - 40 ||
      rect.top > rootRect.bottom + 40 ||
      rect.right < rootRect.left - 40 ||
      rect.left > rootRect.right + 40
    ) {
      return;
    }

    const overflowY = cs.overflowY;
    const overflowX = cs.overflowX;
    const isVertScrollable =
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
      node.scrollHeight > node.clientHeight + 2;
    const isHorizScrollable =
      (overflowX === 'auto' || overflowX === 'scroll' || overflowX === 'overlay') &&
      node.scrollWidth > node.clientWidth + 2;

    const prunedInThisContainer = new Set<HTMLElement>();

    if (isVertScrollable || isHorizScrollable) {
      const scrollTop = node.scrollTop;
      const scrollLeft = node.scrollLeft;
      const borderTop = parseFloat(cs.borderTopWidth) || 0;
      const paddingTop = parseFloat(cs.paddingTop) || 0;
      const borderLeft = parseFloat(cs.borderLeftWidth) || 0;

      const isFlex = cs.display === 'flex' || cs.display === 'inline-flex';
      const isSingleColVertical =
        isVertScrollable &&
        scrollLeft === 0 &&
        cs.display !== 'grid' &&
        cs.display !== 'inline-grid' &&
        (!isFlex ||
          (cs.flexDirection === 'column' &&
            cs.flexWrap !== 'wrap' &&
            cs.flexWrap !== 'wrap-reverse')) &&
        node.children.length > 0 &&
        !hasNonWhitespaceDirectTextNode(node);

      const shouldProcess =
        scrollTop > 0 ||
        scrollLeft > 0 ||
        (isSingleColVertical && node.children.length > 20);

      if (shouldProcess) {
        const scrollId = String(++scrollSeq);
        tag(node, 'data-cap-scroll-id', scrollId);

        let usedAnchorShift = false;

        if (isSingleColVertical) {
          const directChildren = Array.from(node.children) as HTMLElement[];
          let anchorChild: HTMLElement | null = null;
          let anchorMarginTop = 0;
          const stickyChildren: StickyPinnedInfo[] = [];

          // Effective vertical clipping window intersected with screen bounds
          const visTop = Math.max(rect.top, rootRect.top) - VIEWPORT_BUFFER_PX;
          const visBottom = Math.min(rect.bottom, rootRect.bottom) + VIEWPORT_BUFFER_PX;

          for (const child of directChildren) {
            if (!shouldIncludeCaptureNode(child, ignoreControlCenter, ignoreDynamicIsland)) continue;
            const childCs = window.getComputedStyle(child);
            if (childCs.display === 'none') continue;

            const pos = childCs.position;
            if (pos === 'absolute' || pos === 'fixed') {
              continue;
            }

            const cRect = child.getBoundingClientRect();

            if (pos === 'sticky') {
              if (cRect.bottom < visTop || cRect.top > visBottom) {
                tag(child, 'data-cap-prune', 'true');
                prunedInThisContainer.add(child);
              } else {
                const stickyId = `${scrollId}_s_${++stickySeq}`;
                tag(child, 'data-cap-sticky-id', stickyId);
                stickyChildren.push({
                  stickyId,
                  top: cRect.top - rect.top - borderTop,
                  left: cRect.left - rect.left - borderLeft,
                  width: cRect.width,
                  height: cRect.height,
                });
              }
              continue;
            }

            // Normal flow child: prune if strictly outside visible scroll window
            const isOutside =
              (cRect.height > 0 && (cRect.bottom < visTop || cRect.top > visBottom)) ||
              (cRect.height === 0 && (cRect.top < visTop || cRect.top > visBottom));

            if (isOutside && directChildren.length > 1) {
              tag(child, 'data-cap-prune', 'true');
              prunedInThisContainer.add(child);
              continue;
            }

            if (!anchorChild && (cRect.height > 0 || directChildren.length === 1)) {
              anchorChild = child;
              anchorMarginTop = cRect.top - (rect.top + borderTop + paddingTop);
            }
          }

          if (anchorChild) {
            tag(anchorChild, 'data-cap-anchor-id', scrollId);
            records.push({
              id: scrollId,
              mode: 'anchor-shift',
              scrollTop,
              scrollLeft,
              lockedHeight: rect.height,
              lockedWidth: rect.width,
              anchorMarginTop,
              isFlexCol: cs.display.includes('flex'),
              needsRelativePos: stickyChildren.length > 0 && cs.position === 'static',
              stickyChildren,
            });
            usedAnchorShift = true;
          }
        }

        if (!usedAnchorShift && (scrollTop > 0 || scrollLeft > 0)) {
          records.push({
            id: scrollId,
            mode: 'native-scroll',
            scrollTop,
            scrollLeft,
            lockedHeight: rect.height,
            lockedWidth: rect.width,
            anchorMarginTop: 0,
            isFlexCol: cs.display.includes('flex'),
            needsRelativePos: false,
            stickyChildren: [],
          });
        }
      }
    }

    // Recurse only into non-pruned visible children
    const children = node.children;
    for (let i = 0; i < children.length; i++) {
      const child = children[i];
      if (child instanceof HTMLElement && !prunedInThisContainer.has(child)) {
        walk(child);
      }
    }
  };

  walk(rootEl);

  const cleanup = () => {
    for (let i = taggedAttrs.length - 1; i >= 0; i--) {
      const { el, attr } = taggedAttrs[i];
      try {
        el.removeAttribute(attr);
      } catch {
        // ignore
      }
    }
  };

  return { records, cleanup };
}

/**
 * Applies prepared scroll viewport transforms & pruning inside a cloned capture document
 * AFTER stylesheets and fonts have loaded.
 */
function applyPreparedViewportToClone(
  clonedRoot: HTMLElement,
  records: CapturedScrollRecord[]
): void {
  // Belt-and-suspenders removal of any pruned nodes that a capture engine still cloned
  clonedRoot.querySelectorAll('[data-cap-prune="true"]').forEach((node) => {
    if (node.parentNode) {
      node.parentNode.removeChild(node);
    }
  });

  // Process anchor-shift containers first so layout heights stabilize before native-scroll restores
  for (const rec of records) {
    const clonedScrollEl = clonedRoot.querySelector<HTMLElement>(
      `[data-cap-scroll-id="${rec.id}"]`
    );
    if (!clonedScrollEl) continue;

    if (rec.mode === 'anchor-shift') {
      clonedScrollEl.style.setProperty('overflow', 'hidden', 'important');
      clonedScrollEl.style.setProperty('height', `${rec.lockedHeight}px`, 'important');
      clonedScrollEl.style.setProperty('max-height', `${rec.lockedHeight}px`, 'important');
      clonedScrollEl.style.setProperty('min-height', `${rec.lockedHeight}px`, 'important');
      if (rec.isFlexCol) {
        clonedScrollEl.style.setProperty('justify-content', 'flex-start', 'important');
      }
      if (rec.needsRelativePos) {
        clonedScrollEl.style.setProperty('position', 'relative', 'important');
      }
      clonedScrollEl.scrollTop = 0;
      clonedScrollEl.scrollLeft = 0;

      // Pin any visible sticky headers to their exact live coordinates without shifting flow children
      for (const st of rec.stickyChildren) {
        const clonedSticky = clonedScrollEl.querySelector<HTMLElement>(
          `[data-cap-sticky-id="${st.stickyId}"]`
        );
        if (clonedSticky) {
          clonedSticky.style.setProperty('position', 'absolute', 'important');
          clonedSticky.style.setProperty('top', `${st.top}px`, 'important');
          clonedSticky.style.setProperty('left', `${st.left}px`, 'important');
          clonedSticky.style.setProperty('width', `${st.width}px`, 'important');
          clonedSticky.style.setProperty('z-index', '25', 'important');
          clonedSticky.style.setProperty('margin', '0px', 'important');
        }
      }

      const clonedAnchor = clonedScrollEl.querySelector<HTMLElement>(
        `[data-cap-anchor-id="${rec.id}"]`
      );
      if (clonedAnchor) {
        clonedAnchor.style.setProperty('margin-top', `${rec.anchorMarginTop}px`, 'important');
        clonedAnchor.style.setProperty('margin-block-start', `${rec.anchorMarginTop}px`, 'important');
      }
    }
  }

  // Restore native scroll positions for grids / horizontal scrollers AFTER stylesheets have loaded
  for (const rec of records) {
    if (rec.mode !== 'native-scroll') continue;
    const clonedScrollEl = clonedRoot.querySelector<HTMLElement>(
      `[data-cap-scroll-id="${rec.id}"]`
    );
    if (!clonedScrollEl) continue;
    clonedScrollEl.scrollTop = rec.scrollTop;
    clonedScrollEl.scrollLeft = rec.scrollLeft;
  }
}

function sanitizeClonedNode(
  clonedNode: Node,
  scrollRecordMap?: Map<string, CapturedScrollRecord>,
  anchorRecordMap?: Map<string, CapturedScrollRecord>,
  stickyRecordMap?: Map<string, StickyPinnedInfo>
): void {
  if (clonedNode instanceof HTMLElement) {
    clonedNode.style.removeProperty('-webkit-mask-image');
    clonedNode.style.removeProperty('mask-image');
    clonedNode.style.removeProperty('mask');
    clonedNode.style.removeProperty('-webkit-mask');
    clonedNode.style.contentVisibility = 'visible';
    clonedNode.style.contain = 'none';
    clonedNode.style.removeProperty('contain-intrinsic-size');
    clonedNode.style.removeProperty('contain-intrinsic-block-size');
    clonedNode.style.removeProperty('contain-intrinsic-inline-size');
    clonedNode.style.removeProperty('contain-intrinsic-width');
    clonedNode.style.removeProperty('contain-intrinsic-height');
    clonedNode.style.transition = 'none';
    clonedNode.style.animation = 'none';

    const scrollId = clonedNode.getAttribute('data-cap-scroll-id');
    if (scrollId && scrollRecordMap) {
      const rec = scrollRecordMap.get(scrollId);
      if (rec && rec.mode === 'anchor-shift') {
        clonedNode.style.setProperty('overflow', 'hidden', 'important');
        clonedNode.style.setProperty('height', `${rec.lockedHeight}px`, 'important');
        clonedNode.style.setProperty('max-height', `${rec.lockedHeight}px`, 'important');
        clonedNode.style.setProperty('min-height', `${rec.lockedHeight}px`, 'important');
        if (rec.isFlexCol) {
          clonedNode.style.setProperty('justify-content', 'flex-start', 'important');
        }
        if (rec.needsRelativePos) {
          clonedNode.style.setProperty('position', 'relative', 'important');
        }
      }
    }

    const anchorId = clonedNode.getAttribute('data-cap-anchor-id');
    if (anchorId && anchorRecordMap) {
      const rec = anchorRecordMap.get(anchorId);
      if (rec && rec.mode === 'anchor-shift') {
        clonedNode.style.setProperty('margin-top', `${rec.anchorMarginTop}px`, 'important');
        clonedNode.style.setProperty('margin-block-start', `${rec.anchorMarginTop}px`, 'important');
      }
    }

    const stickyId = clonedNode.getAttribute('data-cap-sticky-id');
    if (stickyId && stickyRecordMap) {
      const st = stickyRecordMap.get(stickyId);
      if (st) {
        clonedNode.style.setProperty('position', 'absolute', 'important');
        clonedNode.style.setProperty('top', `${st.top}px`, 'important');
        clonedNode.style.setProperty('left', `${st.left}px`, 'important');
        clonedNode.style.setProperty('width', `${st.width}px`, 'important');
        clonedNode.style.setProperty('z-index', '25', 'important');
        clonedNode.style.setProperty('margin', '0px', 'important');
      }
    } else if (clonedNode.style.position === 'sticky') {
      clonedNode.style.position = 'relative';
    }
  }
}

function withCaptureTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Screenshot capture timed out after ${timeoutMs}ms`));
    }, timeoutMs);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function buildModernScreenshotOptions(
  width: number,
  height: number,
  scale: number,
  stripExternalImages: boolean,
  ignoreControlCenter = false,
  records: CapturedScrollRecord[] = [],
  ignoreDynamicIsland = false
) {
  const scrollRecordMap = new Map<string, CapturedScrollRecord>();
  const anchorRecordMap = new Map<string, CapturedScrollRecord>();
  const stickyRecordMap = new Map<string, StickyPinnedInfo>();

  for (const r of records) {
    scrollRecordMap.set(r.id, r);
    if (r.mode === 'anchor-shift') {
      anchorRecordMap.set(r.id, r);
      for (const st of r.stickyChildren) {
        stickyRecordMap.set(st.stickyId, st);
      }
    }
  }

  return {
    width,
    height,
    scale,
    backgroundColor: '#000000',
    timeout: 1500,
    features: {
      copyScrollbar: false,
      removeAbnormalAttributes: true,
      removeControlCharacter: true,
      fixSvgXmlDecode: true,
      restoreScrollPosition: true,
    },
    fetch: {
      placeholderImage: TRANSPARENT_1PX_PNG,
    },
    fetchFn: async (url: string) => {
      const isExternal = /^https?:\/\//i.test(url) && !url.startsWith(window.location.origin);
      if (isExternal && (stripExternalImages || failedExternalUrls.has(url))) {
        return TRANSPARENT_1PX_PNG;
      }
      return false as const;
    },
    style: {
      margin: '0',
      transform: 'none',
      borderRadius: '0',
    },
    filter: (node: Node) =>
      shouldIncludeCaptureNode(node, ignoreControlCenter, ignoreDynamicIsland),
    onCloneEachNode: (clonedNode: Node) =>
      sanitizeClonedNode(clonedNode, scrollRecordMap, anchorRecordMap, stickyRecordMap),
  };
}

/**
 * Fast, scroll-accurate, non-blocking screenshot capture directly to a compressed JPEG Blob:
 * 1. Strict `isCapturing` concurrency lock prevents overlapping calls
 * 2. Prepares live scroll viewport snapshot + off-screen DOM pruning so scrolled chats,
 *    long feeds, and 1,100+ member WhatsApp groups capture at their exact visible scroll position
 * 3. Primary `html2canvas-pro` + `modern-screenshot` fallbacks, all honoring pruned off-screen
 *    subtrees and exact scroll offsets
 * 4. Compresses output directly to a JPEG Blob (`quality: 0.82`)
 * 5. Immediately releases canvas memory and cleans all temporary capture attributes
 */
export async function captureScreenToJpegBlob(
  element: HTMLElement,
  options?: CaptureScreenshotOptions
): Promise<CapturedScreenshotResult | null> {
  if (isCapturing) return null;
  isCapturing = true;

  const ignoreControlCenter = Boolean(options?.ignoreControlCenter);
  const ignoreDynamicIsland = options?.ignoreDynamicIsland ?? true;
  const captureScale = options?.scale && options.scale > 0 ? options.scale : 1;
  const jpegQuality =
    options?.jpegQuality && options.jpegQuality > 0 && options.jpegQuality <= 1
      ? options.jpegQuality
      : 0.82;
  let capturedCanvas: HTMLCanvasElement | null = null;
  let prepared: PreparedCaptureViewport | null = null;

  try {
    const width = element.clientWidth || 366;
    const height = element.clientHeight || 820;

    if (failedExternalUrls.size > MAX_FAILED_URL_CACHE) {
      failedExternalUrls.clear();
    }

    // Measure live scroll positions & tag off-screen rows BEFORE any cloning occurs
    prepared = prepareCaptureViewport(element, ignoreControlCenter, ignoreDynamicIsland);

    let blob: Blob | null = null;
    let outWidth = width;
    let outHeight = height;

    // Pass 1 (Primary): html2canvas-pro at configured scale (default 1, 2 for iPhone 18 Pro)
    try {
      capturedCanvas = await withCaptureTimeout(
        html2canvas(element, {
          scale: captureScale,
          logging: false,
          removeContainer: true,
          useCORS: true,
          allowTaint: false,
          imageTimeout: 1500,
          backgroundColor: '#000000',
          ignoreElements: (el) =>
            !shouldIncludeCaptureNode(el, ignoreControlCenter, ignoreDynamicIsland),
          onclone: (clonedDoc, clonedEl) => {
            // Prevent CSS @keyframes animations from restarting at `from { opacity: 0 }`
            const freezeStyle = clonedDoc.createElement('style');
            freezeStyle.textContent = `
              *, *::before, *::after {
                animation: none !important;
                animation-duration: 0s !important;
                animation-delay: 0s !important;
                transition: none !important;
                transition-duration: 0s !important;
              }
            `;
            (clonedDoc.head || clonedDoc.documentElement).appendChild(freezeStyle);

            if (clonedEl instanceof HTMLElement) {
              if (ignoreDynamicIsland) {
                clonedEl
                  .querySelectorAll('#dynamic_island_container, #dynamic_island')
                  .forEach((islandEl) => {
                    islandEl.parentNode?.removeChild(islandEl);
                  });
              }

              clonedEl.style.removeProperty('-webkit-mask-image');
              clonedEl.style.removeProperty('mask-image');
              clonedEl.style.transform = 'none';
              clonedEl.style.borderRadius = '0px';
              clonedEl.style.transition = 'none';
              clonedEl
                .querySelectorAll<HTMLElement>('.chat-bubble-opt, .feed-card-opt, .poster-card-opt')
                .forEach((el) => {
                  el.style.contentVisibility = 'visible';
                  el.style.contain = 'none';
                });

              // Apply exact scrolled viewport positions & remove any remaining pruned nodes
              if (prepared) {
                applyPreparedViewportToClone(clonedEl, prepared.records);
              }
            }
          },
        }),
        6000
      );
      if (capturedCanvas.width > 0 && capturedCanvas.height > 0) {
        outWidth = capturedCanvas.width;
        outHeight = capturedCanvas.height;
        blob = await canvasToCompressedJpegBlob(capturedCanvas, jpegQuality);
      }
    } catch {
      // Fall through to Pass 2
    } finally {
      releaseCanvasMemory(capturedCanvas);
      capturedCanvas = null;
    }

    // Pass 2 (Fallback): modern-screenshot at scale: 1
    if (!blob) {
      try {
        capturedCanvas = await withCaptureTimeout(
          domToCanvas(
            element,
            buildModernScreenshotOptions(
              width,
              height,
              captureScale,
              false,
              ignoreControlCenter,
              prepared.records,
              ignoreDynamicIsland
            )
          ),
          4000
        );
        if (capturedCanvas.width > 0 && capturedCanvas.height > 0) {
          outWidth = capturedCanvas.width;
          outHeight = capturedCanvas.height;
          blob = await canvasToCompressedJpegBlob(capturedCanvas, jpegQuality);
        }
      } catch {
        // Fall through to Pass 3
      } finally {
        releaseCanvasMemory(capturedCanvas);
        capturedCanvas = null;
      }
    }

    // Pass 3 (Safe Fallback): modern-screenshot stripping cross-origin external images
    if (!blob) {
      capturedCanvas = await withCaptureTimeout(
        domToCanvas(
          element,
          buildModernScreenshotOptions(
            width,
            height,
            captureScale,
            true,
            ignoreControlCenter,
            prepared.records,
            ignoreDynamicIsland
          )
        ),
        4000
      );
      outWidth = capturedCanvas.width || width;
      outHeight = capturedCanvas.height || height;
      blob = await canvasToCompressedJpegBlob(capturedCanvas, jpegQuality);
      releaseCanvasMemory(capturedCanvas);
      capturedCanvas = null;
    }

    cleanupOrphanedCaptureNodes();

    return {
      blob,
      width: outWidth,
      height: outHeight,
    };
  } finally {
    if (prepared) {
      prepared.cleanup();
      prepared = null;
    }
    releaseCanvasMemory(capturedCanvas);
    capturedCanvas = null;
    cleanupOrphanedCaptureNodes();
    isCapturing = false;
  }
}

export interface SyntheticScreenRecorderHandle {
  stop: () => void;
  cleanup: () => void;
}

const RECORDING_SCALE = 0.72; // Balanced sharpness + smooth mobile/desktop encoding
const RECORDING_MAX_FPS = 10; // Smooth real-time feel without freezing main thread
const FRAME_INTERVAL_MS = Math.round(1000 / RECORDING_MAX_FPS); // ~100ms
const MIN_MAIN_THREAD_IDLE_MS = 45; // Keep UI interactive between captured frames

/**
 * Reliable screen recorder using modern-screenshot onto canvas.captureStream()
 * compiled into a playable WebM/MP4 MediaRecorder Blob.
 */
export function startSyntheticScreenRecorder(
  targetEl: HTMLElement,
  onComplete: (blob: Blob, mimeType: string) => void,
  onError?: (err: unknown) => void
): SyntheticScreenRecorderHandle {
  const rect = targetEl.getBoundingClientRect();
  const cssWidth = Math.max(2, Math.round(targetEl.clientWidth || rect.width || 366));
  const cssHeight = Math.max(2, Math.round(targetEl.clientHeight || rect.height || 820));

  // Scale down & round to even pixel dimensions required by video encoders
  const width = Math.max(2, Math.floor((cssWidth * RECORDING_SCALE) / 2) * 2);
  const height = Math.max(2, Math.floor((cssHeight * RECORDING_SCALE) / 2) * 2);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });

  if (!ctx) {
    releaseCanvasMemory(canvas);
    throw new Error('Canvas 2D context is unavailable.');
  }

  // Paint initial background color matching the target screen so frame 0 isn't blank
  const initialBg = window.getComputedStyle(targetEl).backgroundColor || '#09090b';
  ctx.fillStyle = initialBg && initialBg !== 'rgba(0, 0, 0, 0)' ? initialBg : '#09090b';
  ctx.fillRect(0, 0, width, height);

  const captureStreamFn =
    canvas.captureStream ||
    (canvas as unknown as { mozCaptureStream?: (fps?: number) => MediaStream }).mozCaptureStream;

  if (typeof captureStreamFn !== 'function' || typeof MediaRecorder === 'undefined') {
    releaseCanvasMemory(canvas);
    throw new Error('Canvas stream recording is not supported in this browser.');
  }

  const stream = captureStreamFn.call(canvas, RECORDING_MAX_FPS);
  const videoTrack = stream.getVideoTracks()[0] as
    | (MediaStreamTrack & { requestFrame?: () => void })
    | undefined;

  // Prefer native MP4 (H.264) first so videos play cleanly in mobile Gallery / Photos apps
  const mimeOptions = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp8',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const chosenMimeType =
    mimeOptions.find((t) => {
      try {
        return MediaRecorder.isTypeSupported(t);
      } catch {
        return false;
      }
    }) || '';

  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: 1_500_000,
  };
  if (chosenMimeType) {
    recorderOptions.mimeType = chosenMimeType;
  }

  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, recorderOptions);
  } catch {
    try {
      recorder = chosenMimeType
        ? new MediaRecorder(stream, { mimeType: chosenMimeType })
        : new MediaRecorder(stream);
    } catch {
      recorder = new MediaRecorder(stream);
    }
  }

  const chunks: BlobPart[] = [];
  let stopped = false;
  let cleanedUp = false;
  let hasDrawnFrame = false;
  let inFlight = false;
  let useHtml2CanvasOnly = false;
  let loopTimer: ReturnType<typeof setTimeout> | null = null;
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

  const isCanvasMostlyBlank = (c: HTMLCanvasElement): boolean => {
    try {
      const sampleCtx = c.getContext('2d');
      if (!sampleCtx || c.width === 0 || c.height === 0) return true;
      const pts: Array<[number, number]> = [
        [0.2, 0.2],
        [0.5, 0.2],
        [0.5, 0.5],
        [0.8, 0.5],
        [0.5, 0.8],
      ];
      let nonBlack = 0;
      for (const [px, py] of pts) {
        const d = sampleCtx.getImageData(
          Math.floor(c.width * px),
          Math.floor(c.height * py),
          1,
          1
        ).data;
        if (d[3] > 20 && (d[0] > 8 || d[1] > 8 || d[2] > 8)) nonBlack++;
      }
      return nonBlack === 0;
    } catch {
      return false;
    }
  };

  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    stopped = true;
    if (loopTimer) {
      clearTimeout(loopTimer);
      loopTimer = null;
    }
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
    try {
      stream.getTracks().forEach((track) => track.stop());
    } catch {
      // ignore
    }
    releaseCanvasMemory(canvas);
    cleanupOrphanedCaptureNodes();
  };

  recorder.ondataavailable = (event: BlobEvent) => {
    if (event.data && event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  recorder.onerror = (event) => {
    cleanup();
    if (onError) onError(event);
  };

  recorder.onstop = () => {
    const finalMime = recorder.mimeType || chosenMimeType || 'video/mp4';
    const blob =
      chunks.length > 0 ? new Blob(chunks, { type: finalMime }) : null;
    cleanup();
    if (blob && blob.size > 0) {
      onComplete(blob, finalMime);
    } else if (onError) {
      onError(new Error('No video data was recorded.'));
    }
  };

  const renderWithHtml2Canvas = async (
    framePrepared: PreparedCaptureViewport
  ): Promise<HTMLCanvasElement | null> => {
    return withCaptureTimeout(
      html2canvas(targetEl, {
        scale: RECORDING_SCALE,
        logging: false,
        removeContainer: true,
        useCORS: true,
        allowTaint: false,
        imageTimeout: 1200,
        backgroundColor: '#09090b',
        ignoreElements: (el) => !shouldIncludeCaptureNode(el, true, false),
        onclone: (_clonedDoc, clonedEl) => {
          if (clonedEl instanceof HTMLElement) {
            clonedEl.style.removeProperty('-webkit-mask-image');
            clonedEl.style.removeProperty('mask-image');
            clonedEl.style.removeProperty('clip-path');
            clonedEl.style.transform = 'none';
            clonedEl.style.borderRadius = '0px';
            clonedEl.style.transition = 'none';
            applyPreparedViewportToClone(clonedEl, framePrepared.records);
          }
        },
      }),
      2600
    );
  };

  const renderFrameOnce = async () => {
    if (inFlight || stopped) return;
    inFlight = true;
    let frameCanvas: HTMLCanvasElement | null = null;
    let framePrepared: PreparedCaptureViewport | null = null;

    try {
      framePrepared = prepareCaptureViewport(targetEl, true, false);
      if (!useHtml2CanvasOnly) {
        try {
          frameCanvas = await withCaptureTimeout(
            domToCanvas(
              targetEl,
              buildModernScreenshotOptions(
                cssWidth,
                cssHeight,
                RECORDING_SCALE,
                false,
                true,
                framePrepared.records,
                false
              )
            ),
            2000
          );
          if (!frameCanvas || isCanvasMostlyBlank(frameCanvas)) {
            releaseCanvasMemory(frameCanvas);
            frameCanvas = null;
            useHtml2CanvasOnly = true;
          }
        } catch {
          useHtml2CanvasOnly = true;
        }
      }

      if (!frameCanvas && !stopped) {
        try {
          frameCanvas = await renderWithHtml2Canvas(framePrepared);
        } catch {
          // Final attempt: modern-screenshot stripping external images
          frameCanvas = await withCaptureTimeout(
            domToCanvas(
              targetEl,
              buildModernScreenshotOptions(
                cssWidth,
                cssHeight,
                RECORDING_SCALE,
                true,
                true,
                framePrepared.records,
                false
              )
            ),
            2000
          );
        }
      }

      if (!stopped && frameCanvas && frameCanvas.width > 0 && frameCanvas.height > 0) {
        ctx.drawImage(frameCanvas, 0, 0, width, height);
        hasDrawnFrame = true;
        if (videoTrack && typeof videoTrack.requestFrame === 'function') {
          videoTrack.requestFrame();
        }
      }
    } catch {
      // Keep recording alive if one frame fails
    } finally {
      if (framePrepared) {
        framePrepared.cleanup();
        framePrepared = null;
      }
      releaseCanvasMemory(frameCanvas);
      frameCanvas = null;
      inFlight = false;
    }
  };

  const scheduleNextFrame = (elapsedMs: number) => {
    if (stopped) return;
    const delay = Math.max(MIN_MAIN_THREAD_IDLE_MS, FRAME_INTERVAL_MS - elapsedMs);
    loopTimer = setTimeout(() => {
      void loopCapture();
    }, delay);
  };

  const loopCapture = async () => {
    if (stopped) return;
    const start = performance.now();
    await renderFrameOnce();
    scheduleNextFrame(performance.now() - start);
  };

  // Start recording immediately after painting initial frame, and push periodic frames so encoders always flush duration
  try {
    recorder.start(250);
  } catch {
    recorder.start();
  }

  // Heartbeat pushes current canvas frame so playback timeline advances smoothly even while screen is idle
  heartbeatTimer = setInterval(() => {
    if (stopped) return;
    if (hasDrawnFrame && videoTrack && typeof videoTrack.requestFrame === 'function') {
      try {
        videoTrack.requestFrame();
      } catch {
        // ignore
      }
    }
  }, 200);

  // Grab first frame quickly right after Control Center starts closing
  loopTimer = setTimeout(() => {
    void loopCapture();
  }, 120);

  return {
    stop: () => {
      if (stopped) return;
      stopped = true;
      if (loopTimer) {
        clearTimeout(loopTimer);
        loopTimer = null;
      }
      if (heartbeatTimer) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = null;
      }
      if (recorder.state !== 'inactive') {
        try {
          if (recorder.state === 'recording' && typeof recorder.requestData === 'function') {
            recorder.requestData();
          }
        } catch {
          // ignore
        }
        try {
          recorder.stop();
        } catch {
          cleanup();
        }
      } else {
        cleanup();
      }
    },
    cleanup,
  };
}

export function triggerFileDownload(href: string, filename: string): void {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  setTimeout(() => {
    if (link.parentNode) {
      link.parentNode.removeChild(link);
    }
  }, 150);
}
