import React, { useEffect, useRef, useState } from 'react';
import {
  Globe,
  Mic,
  Video,
  Film,
  ShoppingCart,
  Layers,
  Home,
  ArrowLeft,
  Upload,
  Check,
  Copy,
  Trash2,
  Clock,
  CheckCircle2,
  Building2,
  CreditCard,
  X,
  RefreshCw,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  AUDIO_UNIT_PRICE_NGN,
  TOOLS_STATE_EVENT,
  ToolsAudioPlatform,
  ToolsCartItem,
  ToolsCheckoutSession,
  ToolsUsageItem,
  ToolsVideoEditPlatform,
  ToolsWebsiteDeliveryOption,
  ToolsWebsiteTier,
  VIDEO_CALL_UNIT_PRICE_NGN,
  VIDEO_EDIT_UNIT_PRICE_NGN,
  WEBSITE_DELIVERY_META,
  WEBSITE_PRICING_NGN,
  addItemToToolsCart,
  buildWebsiteUrlParts,
  checkAndCompletePendingToolsCheckout,
  checkToolsScheduledDeliveries,
  clearToolsCheckoutSession,
  createToolsCheckoutSession,
  formatDurationClock,
  formatNairaTools,
  formatVideoCallDuration,
  getWebsiteScriptText,
  normalizeDomainExtension,
  readToolsCart,
  readToolsCheckoutSession,
  readToolsUsage,
  removeItemFromToolsCart,
  setPendingToolDispatch,
} from '../lib/toolsCom';
import {
  getVaultMedia,
  saveVaultMedia,
  serializeImageToPermanentDataUrl,
} from '../lib/permanentPhotoVault';
import { DurationWheelPicker } from './DurationWheelPicker';
import { getSimulatedTime, SIMULATED_TIME_OFFSET_EVENT } from '../lib/time';

interface ToolsComSiteProps {
  systemTime: Date;
  onTriggerNotification: (title: string, body: string) => void;
  addLog: (msg: string) => void;
  setActiveApp?: (id: string | null) => void;
}

type ToolsNavTab = 'home' | 'cart' | 'usage';
type ToolsCategory = 'menu' | 'websites' | 'audio' | 'video_call' | 'video_edit';

const VaultThumb: React.FC<{ vaultKey?: string; alt?: string; className?: string }> = ({
  vaultKey,
  alt = '',
  className = 'w-12 h-12 rounded-xl object-cover',
}) => {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    if (!vaultKey) {
      setSrc(null);
      return;
    }
    void getVaultMedia(vaultKey).then((val) => {
      if (active) setSrc(val);
    });
    return () => {
      active = false;
    };
  }, [vaultKey]);

  if (!src) return null;
  return <img src={src} alt={alt} className={className} />;
};

export const ToolsComSite: React.FC<ToolsComSiteProps> = ({
  onTriggerNotification,
  addLog,
  setActiveApp,
}) => {
  const [navTab, setNavTab] = useState<ToolsNavTab>('home');
  const [category, setCategory] = useState<ToolsCategory>('menu');

  const [cart, setCart] = useState<ToolsCartItem[]>(() => readToolsCart());
  const [usage, setUsage] = useState<ToolsUsageItem[]>(() => readToolsUsage());
  const [checkoutSession, setCheckoutSession] = useState<ToolsCheckoutSession | null>(() =>
    readToolsCheckoutSession()
  );

  // Toast / status message
  const [bannerMsg, setBannerMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Website Builder state
  const [webTier, setWebTier] = useState<ToolsWebsiteTier>('common');
  const [webName, setWebName] = useState('');
  const [webBio, setWebBio] = useState('');
  const [webDesc, setWebDesc] = useState('');
  const [domainPreset, setDomainPreset] = useState<'.com' | '.app' | 'other'>('.com');
  const [customDomainExt, setCustomDomainExt] = useState('.');
  const [webDelivery, setWebDelivery] = useState<ToolsWebsiteDeliveryOption>('1_week');
  const [webPhotoDataUrl, setWebPhotoDataUrl] = useState<string | null>(null);
  const [webLogoDataUrl, setWebLogoDataUrl] = useState<string | null>(null);
  const webPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const webLogoInputRef = useRef<HTMLInputElement | null>(null);

  // Audio Builder state
  const [audioPlatform, setAudioPlatform] = useState<ToolsAudioPlatform>('WhatsApp');
  const [audioDurationSec, setAudioDurationSec] = useState<number>(5);
  const [audioQty, setAudioQty] = useState<string>('1');

  // Video Call Builder state
  const [vcDurationSec, setVcDurationSec] = useState<number>(18);
  const [vcQty, setVcQty] = useState<string>('1');

  // Video Edit Builder state
  const [veDurationSec, setVeDurationSec] = useState<number>(9);
  const [vePictureDataUrl, setVePictureDataUrl] = useState<string | null>(null);
  const [veQty, setVeQty] = useState<string>('1');
  const vePictureInputRef = useRef<HTMLInputElement | null>(null);

  // Cart name prompt modal for Video Call & Video Edit
  const [cartLabelPrompt, setCartLabelPrompt] = useState<{
    kind: 'video_call' | 'video_edit';
    labelInput: string;
  } | null>(null);

  // Usage: revealed website scripts map (usageId -> boolean)
  const [revealedScripts, setRevealedScripts] = useState<Record<string, boolean>>({});

  // Usage: Use modals
  const [activeAudioUse, setActiveAudioUse] = useState<Extract<ToolsUsageItem, { kind: 'audio' }> | null>(null);
  const [audioCustomVoice, setAudioCustomVoice] = useState('');
  const [audioWhatToSay, setAudioWhatToSay] = useState('');

  const [activeVcUse, setActiveVcUse] = useState<Extract<ToolsUsageItem, { kind: 'video_call' }> | null>(null);
  const [vcMeName, setVcMeName] = useState('');
  const [vcReceiverName, setVcReceiverName] = useState('');
  const [vcTopic, setVcTopic] = useState('');
  const [vcDescription, setVcDescription] = useState('');
  const [vcPlatform, setVcPlatform] = useState<'WhatsApp' | 'Messenger' | 'Inbox'>('WhatsApp');

  const [activeVeUse, setActiveVeUse] = useState<Extract<ToolsUsageItem, { kind: 'video_edit' }> | null>(null);
  const [veDescription, setVeDescription] = useState('');
  const [vePlatform, setVePlatform] = useState<ToolsVideoEditPlatform>('WhatsApp');

  const [isVerifyingPay, setIsVerifyingPay] = useState(false);
  const [payCheckFeedback, setPayCheckFeedback] = useState<string | null>(null);

  const syncAll = () => {
    checkToolsScheduledDeliveries(getSimulatedTime());
    checkAndCompletePendingToolsCheckout();
    setCart(readToolsCart());
    setUsage(readToolsUsage());
    setCheckoutSession(readToolsCheckoutSession());
  };

  useEffect(() => {
    syncAll();
    const handleSync = () => {
      setCart(readToolsCart());
      setUsage(readToolsUsage());
      setCheckoutSession(readToolsCheckoutSession());
    };
    const handleMonipay = () => {
      checkAndCompletePendingToolsCheckout();
      handleSync();
    };
    window.addEventListener(TOOLS_STATE_EVENT, handleSync);
    window.addEventListener(SIMULATED_TIME_OFFSET_EVENT, syncAll);
    window.addEventListener('monipay_external_update', handleMonipay);
    window.addEventListener('focus', syncAll);
    return () => {
      window.removeEventListener(TOOLS_STATE_EVENT, handleSync);
      window.removeEventListener(SIMULATED_TIME_OFFSET_EVENT, syncAll);
      window.removeEventListener('monipay_external_update', handleMonipay);
      window.removeEventListener('focus', syncAll);
    };
  }, []);

  const showToast = (text: string, kind: 'ok' | 'err' = 'ok') => {
    setBannerMsg({ kind, text });
    setTimeout(() => {
      setBannerMsg((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  };

  const handleCopyValue = (val: string, keyId: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(keyId);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === keyId ? null : prev));
    }, 1800);
  };

  // Resolved domain extension
  const activeDomainExt =
    domainPreset === 'other' ? normalizeDomainExtension(customDomainExt) : domainPreset;
  const urlPreview = buildWebsiteUrlParts(webName || 'dorren', activeDomainExt);
  const currentWebPrice = WEBSITE_PRICING_NGN[webTier][webDelivery];

  const handleUploadImage = async (
    file: File | undefined,
    setter: (dataUrl: string) => void
  ) => {
    if (!file) return;
    try {
      const permanentDataUrl = await serializeImageToPermanentDataUrl(file, 1280, 0.88);
      setter(permanentDataUrl);
    } catch {
      showToast('Could not read image file.', 'err');
    }
  };

  const buildWebsiteCartItem = async (): Promise<ToolsCartItem | null> => {
    if (!webName.trim()) {
      showToast('Enter a website name first.', 'err');
      return null;
    }
    if (!webBio.trim()) {
      showToast('Enter a website bio.', 'err');
      return null;
    }
    if (!webDesc.trim()) {
      showToast('Enter a website description.', 'err');
      return null;
    }
    if (domainPreset === 'other' && (!customDomainExt.startsWith('.') || customDomainExt.trim().length < 2)) {
      showToast('Custom domain must start with . (e.g. .io or .store).', 'err');
      return null;
    }
    if (webTier === 'expert' && !webPhotoDataUrl) {
      showToast('Expert websites require a Website Photo.', 'err');
      return null;
    }

    const parts = buildWebsiteUrlParts(webName, activeDomainExt);
    const id = `tcart_web_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    let photoVaultKey: string | undefined;
    let logoVaultKey: string | undefined;

    if (webTier === 'expert' && webPhotoDataUrl) {
      photoVaultKey = `tools_com_photo:${id}`;
      await saveVaultMedia(photoVaultKey, webPhotoDataUrl);
    }
    if (webLogoDataUrl) {
      logoVaultKey = `tools_com_logo:${id}`;
      await saveVaultMedia(logoVaultKey, webLogoDataUrl);
    }

    const photoFallbackUrl =
      webTier === 'expert' && webPhotoDataUrl && webPhotoDataUrl.length <= 180_000
        ? webPhotoDataUrl
        : undefined;
    const logoFallbackUrl =
      webLogoDataUrl && webLogoDataUrl.length <= 90_000 ? webLogoDataUrl : undefined;

    return {
      id,
      kind: 'website',
      displayName: webName.trim(),
      tier: webTier,
      websiteName: webName.trim(),
      websiteBio: webBio.trim(),
      websiteDescription: webDesc.trim(),
      domainExt: parts.ext,
      domainFull: parts.domainFull,
      fullUrl: parts.fullUrl,
      deliveryOption: webDelivery,
      deliveryLabel: WEBSITE_DELIVERY_META[webDelivery].label,
      priceNGN: WEBSITE_PRICING_NGN[webTier][webDelivery],
      photoVaultKey,
      logoVaultKey,
      photoFallbackUrl,
      logoFallbackUrl,
      addedAt: getSimulatedTime(),
    };
  };

  const resetWebsiteForm = () => {
    setWebName('');
    setWebBio('');
    setWebDesc('');
    setDomainPreset('.com');
    setCustomDomainExt('.');
    setWebPhotoDataUrl(null);
    setWebLogoDataUrl(null);
  };

  const handleWebsiteAction = async (mode: 'pay' | 'cart') => {
    const item = await buildWebsiteCartItem();
    if (!item) return;

    if (mode === 'cart') {
      addItemToToolsCart(item);
      resetWebsiteForm();
      showToast(`${item.displayName} added to Cart.`);
      setNavTab('cart');
      setCategory('menu');
    } else {
      const session = createToolsCheckoutSession([item], 'direct');
      setCheckoutSession(session);
      resetWebsiteForm();
      addLog(`tools.com: Started MoniPay checkout (${session.accountNumber}) for ${item.displayName}`);
    }
  };

  const parseQty = (raw: string): number => {
    const n = Math.floor(Number(raw));
    if (!Number.isFinite(n) || n < 1) return 0;
    return Math.min(100, n);
  };

  const handleAudioAction = (mode: 'pay' | 'cart') => {
    if (audioDurationSec <= 0) {
      showToast('Select an audio duration above 0 seconds.', 'err');
      return;
    }
    const qty = parseQty(audioQty);
    if (qty < 1 || qty > 100) {
      showToast('Enter usage count between 1 and 100.', 'err');
      return;
    }
    const unitPriceNGN = AUDIO_UNIT_PRICE_NGN[audioPlatform];
    const item: ToolsCartItem = {
      id: `tcart_aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'audio',
      displayName: `${audioPlatform} Audio`,
      platform: audioPlatform,
      durationSec: audioDurationSec,
      quantity: qty,
      unitPriceNGN,
      priceNGN: unitPriceNGN * qty,
      addedAt: getSimulatedTime(),
    };

    if (mode === 'cart') {
      addItemToToolsCart(item);
      showToast(`${item.displayName} added to Cart.`);
      setNavTab('cart');
      setCategory('menu');
    } else {
      const session = createToolsCheckoutSession([item], 'direct');
      setCheckoutSession(session);
      addLog(`tools.com: Started MoniPay checkout (${session.accountNumber}) for ${item.displayName}`);
    }
  };

  const handleVideoCallAction = (mode: 'pay' | 'cart') => {
    if (vcDurationSec <= 0) {
      showToast('Select a video call length above 0 seconds.', 'err');
      return;
    }
    const qty = parseQty(vcQty);
    if (qty < 1 || qty > 100) {
      showToast('Enter usage count between 1 and 100.', 'err');
      return;
    }
    if (mode === 'cart') {
      setCartLabelPrompt({ kind: 'video_call', labelInput: 'for my friend' });
      return;
    }
    const item: ToolsCartItem = {
      id: `tcart_vc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'video_call',
      displayName: 'WhatsApp Video Call',
      customLabel: '',
      platform: 'WhatsApp',
      durationSec: vcDurationSec,
      quantity: qty,
      unitPriceNGN: VIDEO_CALL_UNIT_PRICE_NGN,
      priceNGN: VIDEO_CALL_UNIT_PRICE_NGN * qty,
      addedAt: getSimulatedTime(),
    };
    const session = createToolsCheckoutSession([item], 'direct');
    setCheckoutSession(session);
  };

  const handleVideoEditAction = async (mode: 'pay' | 'cart') => {
    if (veDurationSec <= 0) {
      showToast('Select a video edit duration above 0 seconds.', 'err');
      return;
    }
    if (!vePictureDataUrl) {
      showToast('Select a picture for the video edit.', 'err');
      return;
    }
    const qty = parseQty(veQty);
    if (qty < 1 || qty > 100) {
      showToast('Enter usage count between 1 and 100.', 'err');
      return;
    }
    if (mode === 'cart') {
      setCartLabelPrompt({ kind: 'video_edit', labelInput: 'for my friend' });
      return;
    }
    const id = `tcart_ve_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const pictureVaultKey = `tools_com_video_thumb:${id}`;
    await saveVaultMedia(pictureVaultKey, vePictureDataUrl);
    const item: ToolsCartItem = {
      id,
      kind: 'video_edit',
      displayName: 'Video Edit',
      customLabel: '',
      durationSec: veDurationSec,
      pictureVaultKey,
      quantity: qty,
      unitPriceNGN: VIDEO_EDIT_UNIT_PRICE_NGN,
      priceNGN: VIDEO_EDIT_UNIT_PRICE_NGN * qty,
      addedAt: getSimulatedTime(),
    };
    setVePictureDataUrl(null);
    const session = createToolsCheckoutSession([item], 'direct');
    setCheckoutSession(session);
  };

  const handleConfirmAddToCartWithLabel = async () => {
    if (!cartLabelPrompt) return;
    const cleanLabel = cartLabelPrompt.labelInput.trim() || 'for my friend';
    if (cartLabelPrompt.kind === 'video_call') {
      const qty = parseQty(vcQty);
      if (qty < 1) return;
      const item: ToolsCartItem = {
        id: `tcart_vc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'video_call',
        displayName: `WhatsApp Video Call (${cleanLabel})`,
        customLabel: cleanLabel,
        platform: 'WhatsApp',
        durationSec: vcDurationSec,
        quantity: qty,
        unitPriceNGN: VIDEO_CALL_UNIT_PRICE_NGN,
        priceNGN: VIDEO_CALL_UNIT_PRICE_NGN * qty,
        addedAt: getSimulatedTime(),
      };
      addItemToToolsCart(item);
      setCartLabelPrompt(null);
      showToast(`${item.displayName} added to Cart.`);
      setNavTab('cart');
      setCategory('menu');
    } else {
      const qty = parseQty(veQty);
      if (qty < 1 || !vePictureDataUrl) return;
      const id = `tcart_ve_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const pictureVaultKey = `tools_com_video_thumb:${id}`;
      await saveVaultMedia(pictureVaultKey, vePictureDataUrl);
      const item: ToolsCartItem = {
        id,
        kind: 'video_edit',
        displayName: `Video Edit (${cleanLabel})`,
        customLabel: cleanLabel,
        durationSec: veDurationSec,
        pictureVaultKey,
        quantity: qty,
        unitPriceNGN: VIDEO_EDIT_UNIT_PRICE_NGN,
        priceNGN: VIDEO_EDIT_UNIT_PRICE_NGN * qty,
        addedAt: getSimulatedTime(),
      };
      addItemToToolsCart(item);
      setVePictureDataUrl(null);
      setCartLabelPrompt(null);
      showToast(`${item.displayName} added to Cart.`);
      setNavTab('cart');
      setCategory('menu');
    }
  };

  const handleVerifyPaymentClick = () => {
    setIsVerifyingPay(true);
    setPayCheckFeedback(null);
    setTimeout(() => {
      const completed = checkAndCompletePendingToolsCheckout();
      setIsVerifyingPay(false);
      if (completed) {
        setCart(readToolsCart());
        setUsage(readToolsUsage());
        setCheckoutSession(null);
        setNavTab('usage');
        setCategory('menu');
        showToast('Payment verified! Check Usage and Mail.');
      } else {
        setPayCheckFeedback(
          'No matching MoniPay transfer detected yet. Send the exact amount to the 10-digit account above in MoniPay, then tap Verify.'
        );
      }
    }, 500);
  };

  const handleSubmitAudioUse = () => {
    if (!activeAudioUse) return;
    if (!audioCustomVoice.trim()) {
      showToast('Enter Custom Voice name.', 'err');
      return;
    }
    if (!audioWhatToSay.trim()) {
      showToast('Enter what the voice should say.', 'err');
      return;
    }
    setPendingToolDispatch({
      dispatchId: `tdisp_${Date.now()}`,
      usageId: activeAudioUse.id,
      kind: 'audio',
      platform: activeAudioUse.platform,
      durationSec: activeAudioUse.durationSec,
      customVoice: audioCustomVoice.trim(),
      whatToSay: audioWhatToSay.trim(),
      maxContacts: Math.max(1, activeAudioUse.remainingCount || 1),
      createdAt: getSimulatedTime(),
    });
    const targetPlatform = activeAudioUse.platform;
    setActiveAudioUse(null);
    setAudioCustomVoice('');
    setAudioWhatToSay('');
    if (targetPlatform === 'WhatsApp') {
      setActiveApp?.('whatsapp');
    } else {
      setActiveApp?.('facebook');
    }
    onTriggerNotification(
      'tools.com Audio Ready',
      `Select up to ${Math.max(1, activeAudioUse.remainingCount || 1)} contact(s) in ${targetPlatform} to send.`
    );
  };

  const handleSubmitVideoCallUse = () => {
    if (!activeVcUse) return;
    if (!vcMeName.trim() || !vcReceiverName.trim() || !vcTopic.trim() || !vcDescription.trim()) {
      showToast('Fill in Me, Receiver, Topic, and Description.', 'err');
      return;
    }
    const chosenPlatform = vcPlatform;
    setPendingToolDispatch({
      dispatchId: `tdisp_${Date.now()}`,
      usageId: activeVcUse.id,
      kind: 'video_call',
      platform: chosenPlatform,
      durationSec: activeVcUse.durationSec,
      meName: vcMeName.trim(),
      receiverName: vcReceiverName.trim(),
      topic: vcTopic.trim(),
      description: vcDescription.trim(),
      maxContacts: 1,
      createdAt: getSimulatedTime(),
    });
    setActiveVcUse(null);
    setVcMeName('');
    setVcReceiverName('');
    setVcTopic('');
    setVcDescription('');
    if (chosenPlatform === 'WhatsApp') {
      setActiveApp?.('whatsapp');
    } else if (chosenPlatform === 'Inbox') {
      setActiveApp?.('metabusiness');
    } else {
      setActiveApp?.('facebook');
    }
    onTriggerNotification(
      'tools.com Video Call',
      `Select one contact in ${chosenPlatform} to send.`
    );
  };

  const handleSubmitVideoEditUse = () => {
    if (!activeVeUse) return;
    if (!veDescription.trim()) {
      showToast('Enter a description for this video.', 'err');
      return;
    }
    setPendingToolDispatch({
      dispatchId: `tdisp_${Date.now()}`,
      usageId: activeVeUse.id,
      kind: 'video_edit',
      platform: vePlatform,
      durationSec: activeVeUse.durationSec,
      pictureVaultKey: activeVeUse.pictureVaultKey,
      description: veDescription.trim(),
      maxContacts: Math.max(1, activeVeUse.remainingCount || 1),
      createdAt: getSimulatedTime(),
    });
    const chosenPlatform = vePlatform;
    setActiveVeUse(null);
    setVeDescription('');
    if (chosenPlatform === 'WhatsApp') {
      setActiveApp?.('whatsapp');
    } else {
      setActiveApp?.('metabusiness');
    }
    onTriggerNotification(
      'tools.com Video Edit',
      `Select up to ${Math.max(1, activeVeUse.remainingCount || 1)} contact(s) in ${chosenPlatform} to send.`
    );
  };

  const cartTotalNGN = cart.reduce((acc, item) => acc + item.priceNGN, 0);

  return (
    <div className="min-h-full bg-zinc-950 text-zinc-100 pb-10 font-sans relative">
      {/* Top Website Header */}
      <div className="sticky top-0 z-20 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800 px-3 py-2.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setNavTab('home');
              setCategory('menu');
            }}
            className="text-base font-extrabold tracking-tight text-white flex items-center gap-1.5 cursor-pointer"
          >
            <span className="w-6 h-6 rounded-lg bg-blue-600 flex items-center justify-center text-white text-xs font-black">
              T
            </span>
            <span>tools.com</span>
          </button>

          {/* 3 Primary Navigation Tabs: Home, Cart, Usage */}
          <div className="flex items-center gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
            <button
              type="button"
              onClick={() => {
                setNavTab('home');
                setCategory('menu');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer ${
                navTab === 'home'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Home className="w-3 h-3" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={() => setNavTab('cart')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer ${
                navTab === 'cart'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <ShoppingCart className="w-3 h-3" />
              <span>Cart{cart.length > 0 ? ` (${cart.length})` : ''}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                syncAll();
                setNavTab('usage');
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer ${
                navTab === 'usage'
                  ? 'bg-blue-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Layers className="w-3 h-3" />
              <span>Usage{usage.length > 0 ? ` (${usage.length})` : ''}</span>
            </button>
          </div>
        </div>

        {bannerMsg && (
          <div
            className={`px-3 py-2 rounded-xl text-[11px] font-medium flex items-center justify-between gap-2 border ${
              bannerMsg.kind === 'err'
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
            }`}
          >
            <span>{bannerMsg.text}</span>
            <button type="button" onClick={() => setBannerMsg(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* ======================== HOME TAB ======================== */}
      {navTab === 'home' && (
        <div className="p-3 space-y-4">
          {category === 'menu' && (
            <>
              <div className="rounded-2xl bg-gradient-to-br from-zinc-900 to-zinc-900/60 border border-zinc-800 p-4 space-y-1">
                <h1 className="text-base font-bold text-white">Digital Media & Web Studio</h1>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Order custom Websites, Voice Audio, Live Video Calls, and Video Edits. Delivered straight to Mail and Usage.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setCategory('websites')}
                  className="p-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800 text-left space-y-2.5 transition cursor-pointer active:scale-[0.98]"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center">
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Websites</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">Common & Expert tiers</p>
                  </div>
                  <p className="text-[11px] font-semibold text-blue-400 tabular-nums">From ₦60,000</p>
                </button>

                <button
                  type="button"
                  onClick={() => setCategory('audio')}
                  className="p-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800 text-left space-y-2.5 transition cursor-pointer active:scale-[0.98]"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-600/20 text-emerald-400 flex items-center justify-center">
                    <Mic className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Audio</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">WhatsApp & Messenger</p>
                  </div>
                  <p className="text-[11px] font-semibold text-emerald-400 tabular-nums">From ₦3,000</p>
                </button>

                <button
                  type="button"
                  onClick={() => setCategory('video_call')}
                  className="p-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800 text-left space-y-2.5 transition cursor-pointer active:scale-[0.98]"
                >
                  <div className="w-10 h-10 rounded-xl bg-violet-600/20 text-violet-400 flex items-center justify-center">
                    <Video className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Video Call</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">WhatsApp live calls</p>
                  </div>
                  <p className="text-[11px] font-semibold text-violet-400 tabular-nums">₦10,000 / use</p>
                </button>

                <button
                  type="button"
                  onClick={() => setCategory('video_edit')}
                  className="p-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800 text-left space-y-2.5 transition cursor-pointer active:scale-[0.98]"
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-600/20 text-amber-400 flex items-center justify-center">
                    <Film className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Video Edit</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5">WhatsApp & Inbox</p>
                  </div>
                  <p className="text-[11px] font-semibold text-amber-400 tabular-nums">₦12,000 / use</p>
                </button>
              </div>
            </>
          )}

          {/* ---------- WEBSITES BUILDER ---------- */}
          {category === 'websites' && (
            <div className="space-y-3.5">
              <button
                type="button"
                onClick={() => setCategory('menu')}
                className="text-xs font-semibold text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to tools
              </button>

              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 space-y-3.5">
                <div>
                  <h2 className="text-sm font-bold text-white">Order Website</h2>
                  <p className="text-[11px] text-zinc-400">Choose Common or Expert website preview style</p>
                </div>

                {/* Common vs Expert */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-950 rounded-xl border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setWebTier('common')}
                    className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                      webTier === 'common' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Common
                  </button>
                  <button
                    type="button"
                    onClick={() => setWebTier('expert')}
                    className={`py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                      webTier === 'expert' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Expert
                  </button>
                </div>

                {/* Website Name */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    Website Name
                  </label>
                  <input
                    type="text"
                    value={webName}
                    onChange={(e) => setWebName(e.target.value)}
                    placeholder="e.g. dorren"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Domain Picker */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    Domain
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDomainPreset('.com')}
                      className={`py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                        domainPreset === '.com'
                          ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      .com <span className="text-[9px] block opacity-75">most common</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDomainPreset('.app')}
                      className={`py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                        domainPreset === '.app'
                          ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      .app
                    </button>
                    <button
                      type="button"
                      onClick={() => setDomainPreset('other')}
                      className={`py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer transition ${
                        domainPreset === 'other'
                          ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      Other
                    </button>
                  </div>

                  {domainPreset === 'other' && (
                    <input
                      type="text"
                      value={customDomainExt}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\s+/g, '');
                        setCustomDomainExt(raw.startsWith('.') ? raw : `.${raw.replace(/^\.+/, '')}`);
                      }}
                      placeholder=".io or .store"
                      className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
                    />
                  )}
                  <p className="text-[10.5px] text-zinc-400 font-mono">
                    Link preview: <span className="text-blue-400">{urlPreview.fullUrl}</span>
                  </p>
                </div>

                {/* Website Bio */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    Website Bio (Title headline)
                  </label>
                  <input
                    type="text"
                    value={webBio}
                    onChange={(e) => setWebBio(e.target.value)}
                    placeholder="e.g. Electric Cars, Solar & Clean Energy | Tesla"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                {/* Website Description */}
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    Website Description
                  </label>
                  <textarea
                    rows={3}
                    value={webDesc}
                    onChange={(e) => setWebDesc(e.target.value)}
                    placeholder="Describe your website..."
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500 resize-none"
                  />
                </div>

                {/* Website Photo (ONLY FOR EXPERT) */}
                {webTier === 'expert' && (
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-zinc-300 block">
                      Website Photo (Required for Expert)
                    </label>
                    <input
                      ref={webPhotoInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleUploadImage(e.target.files?.[0], setWebPhotoDataUrl);
                        e.target.value = '';
                      }}
                    />
                    {webPhotoDataUrl ? (
                      <div className="relative rounded-xl overflow-hidden border border-zinc-700">
                        <img src={webPhotoDataUrl} alt="Website banner" className="w-full h-32 object-cover" />
                        <button
                          type="button"
                          onClick={() => setWebPhotoDataUrl(null)}
                          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => webPhotoInputRef.current?.click()}
                        className="w-full py-3 rounded-xl border border-dashed border-zinc-700 hover:border-blue-500 text-xs text-zinc-300 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Upload className="w-4 h-4 text-blue-400" />
                        <span>Upload Website Photo</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Website Logo (Optional) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-zinc-300">
                      Website Logo (Optional)
                    </label>
                    {webLogoDataUrl && (
                      <button
                        type="button"
                        onClick={() => setWebLogoDataUrl(null)}
                        className="text-[10.5px] text-rose-400 cursor-pointer"
                      >
                        Remove logo
                      </button>
                    )}
                  </div>
                  <input
                    ref={webLogoInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handleUploadImage(e.target.files?.[0], setWebLogoDataUrl);
                      e.target.value = '';
                    }}
                  />
                  {webLogoDataUrl ? (
                    <div className="flex items-center gap-2.5 p-2 rounded-xl bg-zinc-950 border border-zinc-800">
                      <img src={webLogoDataUrl} alt="Website logo" className="w-10 h-10 rounded-lg object-contain bg-white/5" />
                      <span className="text-xs text-zinc-300">Logo uploaded</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => webLogoInputRef.current?.click()}
                      className="w-full py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 hover:border-zinc-600 text-xs text-zinc-400 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Logo or Skip</span>
                    </button>
                  )}
                </div>

                {/* Delivery Speed & Price Options */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    Delivery Timeline & Price
                  </label>
                  <div className="space-y-1.5">
                    {(['1_week', '3_days', '24_hours'] as ToolsWebsiteDeliveryOption[]).map((opt) => {
                      const price = WEBSITE_PRICING_NGN[webTier][opt];
                      const meta = WEBSITE_DELIVERY_META[opt];
                      const selected = webDelivery === opt;
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setWebDelivery(opt)}
                          className={`w-full px-3 py-2.5 rounded-xl border flex items-center justify-between text-left transition cursor-pointer ${
                            selected
                              ? 'bg-blue-600/20 border-blue-500 text-white'
                              : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:border-zinc-700'
                          }`}
                        >
                          <div>
                            <p className="text-xs font-bold">{meta.shortLabel}</p>
                            <p className="text-[10.5px] text-zinc-400">{meta.label}</p>
                          </div>
                          <span className="text-xs font-extrabold text-emerald-400 tabular-nums">
                            {formatNairaTools(price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Pay Now or Add to Cart */}
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleWebsiteAction('cart')}
                    className="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleWebsiteAction('pay')}
                    className="py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Pay Now ({formatNairaTools(currentWebPrice)})
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------- AUDIO BUILDER ---------- */}
          {category === 'audio' && (
            <div className="space-y-3.5">
              <button
                type="button"
                onClick={() => setCategory('menu')}
                className="text-xs font-semibold text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to tools
              </button>

              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 space-y-4">
                <div>
                  <h2 className="text-sm font-bold text-white">Voice Audio Tool</h2>
                  <p className="text-[11px] text-zinc-400">Select platform, audio length, and usage count</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAudioPlatform('WhatsApp')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      audioPlatform === 'WhatsApp'
                        ? 'bg-emerald-600/20 border-emerald-500 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <p className="text-xs font-bold">WhatsApp</p>
                    <p className="text-[11px] font-semibold text-emerald-400 mt-0.5 tabular-nums">₦7,000 / use</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAudioPlatform('Messenger')}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                      audioPlatform === 'Messenger'
                        ? 'bg-blue-600/20 border-blue-500 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    <p className="text-xs font-bold">Messenger</p>
                    <p className="text-[11px] font-semibold text-blue-400 mt-0.5 tabular-nums">₦3,000 / use</p>
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    Audio Length ({formatDurationClock(audioDurationSec)})
                  </label>
                  <DurationWheelPicker
                    totalSeconds={audioDurationSec}
                    onChange={setAudioDurationSec}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    How many audio usages (1 - 100)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={audioQty}
                    onChange={(e) => setAudioQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white tabular-nums focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleAudioAction('cart')}
                    className="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAudioAction('pay')}
                    className="py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Pay Now ({formatNairaTools(AUDIO_UNIT_PRICE_NGN[audioPlatform] * Math.max(1, parseQty(audioQty)))})
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------- VIDEO CALL BUILDER (WHATSAPP ONLY) ---------- */}
          {category === 'video_call' && (
            <div className="space-y-3.5">
              <button
                type="button"
                onClick={() => setCategory('menu')}
                className="text-xs font-semibold text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to tools
              </button>

              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-white">WhatsApp Video Call</h2>
                    <p className="text-[11px] text-zinc-400">Live simulated video call entry</p>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-400 tabular-nums">₦10,000 each</span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    Call Length ({formatVideoCallDuration(Math.max(1, vcDurationSec))})
                  </label>
                  <DurationWheelPicker
                    totalSeconds={vcDurationSec}
                    onChange={setVcDurationSec}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    How many video calls (1 - 100)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={vcQty}
                    onChange={(e) => setVcQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white tabular-nums focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleVideoCallAction('cart')}
                    className="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVideoCallAction('pay')}
                    className="py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Pay Now ({formatNairaTools(VIDEO_CALL_UNIT_PRICE_NGN * Math.max(1, parseQty(vcQty)))})
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ---------- VIDEO EDIT BUILDER ---------- */}
          {category === 'video_edit' && (
            <div className="space-y-3.5">
              <button
                type="button"
                onClick={() => setCategory('menu')}
                className="text-xs font-semibold text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to tools
              </button>

              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-white">Video Edit</h2>
                    <p className="text-[11px] text-zinc-400">WhatsApp & Meta Business Inbox</p>
                  </div>
                  <span className="text-xs font-extrabold text-amber-400 tabular-nums">₦12,000 each</span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    Video Duration ({formatDurationClock(veDurationSec)})
                  </label>
                  <DurationWheelPicker
                    totalSeconds={veDurationSec}
                    onChange={setVeDurationSec}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    Select Video Picture
                  </label>
                  <input
                    ref={vePictureInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      void handleUploadImage(e.target.files?.[0], setVePictureDataUrl);
                      e.target.value = '';
                    }}
                  />
                  {vePictureDataUrl ? (
                    <div className="relative rounded-xl overflow-hidden border border-zinc-700">
                      <img src={vePictureDataUrl} alt="Video cover" className="w-full h-40 object-cover" />
                      <button
                        type="button"
                        onClick={() => setVePictureDataUrl(null)}
                        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/75 text-white flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => vePictureInputRef.current?.click()}
                      className="w-full py-3.5 rounded-xl border border-dashed border-zinc-700 hover:border-blue-500 text-xs text-zinc-300 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-amber-400" />
                      <span>Upload Video Picture</span>
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold text-zinc-300 block">
                    How many uses (1 - 100)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={veQty}
                    onChange={(e) => setVeQty(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white tabular-nums focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void handleVideoEditAction('cart')}
                    className="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleVideoEditAction('pay')}
                    className="py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                  >
                    Pay Now ({formatNairaTools(VIDEO_EDIT_UNIT_PRICE_NGN * Math.max(1, parseQty(veQty)))})
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================== CART TAB ======================== */}
      {navTab === 'cart' && (
        <div className="p-3 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Your Cart</h2>
            <span className="text-xs text-zinc-400">{cart.length} item(s)</span>
          </div>

          {cart.length === 0 ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-center space-y-2">
              <ShoppingCart className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-xs font-semibold text-zinc-300">Your cart is empty</p>
              <button
                type="button"
                onClick={() => {
                  setNavTab('home');
                  setCategory('menu');
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
              >
                Browse Tools
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                {cart.map((item) => (
                  <div
                    key={item.id}
                    className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        {item.kind === 'website' && item.photoVaultKey && (
                          <VaultThumb vaultKey={item.photoVaultKey} className="w-11 h-11 rounded-lg object-cover shrink-0" />
                        )}
                        {item.kind === 'video_edit' && (
                          <VaultThumb vaultKey={item.pictureVaultKey} className="w-11 h-11 rounded-lg object-cover shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{item.displayName}</p>
                          {item.kind === 'website' && (
                            <div className="text-[10.5px] text-zinc-400 space-y-0.5 mt-0.5">
                              <p>{item.tier === 'expert' ? 'Expert Website' : 'Common Website'} · {item.domainFull}</p>
                              <p className="truncate">{item.websiteBio}</p>
                              <p>Delivery: {item.deliveryLabel}</p>
                            </div>
                          )}
                          {item.kind === 'audio' && (
                            <p className="text-[10.5px] text-zinc-400 mt-0.5">
                              Length: {formatDurationClock(item.durationSec)} · {item.quantity} usage(s)
                            </p>
                          )}
                          {item.kind === 'video_call' && (
                            <p className="text-[10.5px] text-zinc-400 mt-0.5">
                              Length: {formatVideoCallDuration(item.durationSec)} · {item.quantity} call(s)
                            </p>
                          )}
                          {item.kind === 'video_edit' && (
                            <p className="text-[10.5px] text-zinc-400 mt-0.5">
                              Length: {formatDurationClock(item.durationSec)} · {item.quantity} use(s)
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-xs font-extrabold text-emerald-400 tabular-nums">
                          {formatNairaTools(item.priceNGN)}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            removeItemFromToolsCart(item.id);
                            setCart(readToolsCart());
                          }}
                          className="text-[10.5px] text-rose-400 hover:text-rose-300 mt-1 inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Remove
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const session = createToolsCheckoutSession([item], 'cart');
                        setCheckoutSession(session);
                      }}
                      className="w-full py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-bold cursor-pointer"
                    >
                      Pay for {item.displayName} ({formatNairaTools(item.priceNGN)})
                    </button>
                  </div>
                ))}
              </div>

              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Cart Total</span>
                  <span className="text-sm font-extrabold text-emerald-400 tabular-nums">
                    {formatNairaTools(cartTotalNGN)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const session = createToolsCheckoutSession(cart, 'cart');
                    setCheckoutSession(session);
                  }}
                  className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
                >
                  Pay All ({formatNairaTools(cartTotalNGN)})
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ======================== USAGE TAB ======================== */}
      {navTab === 'usage' && (
        <div className="p-3 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Usage & Purchased Tools</h2>
            <button
              type="button"
              onClick={syncAll}
              className="text-[11px] text-blue-400 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" /> Refresh
            </button>
          </div>

          {usage.length === 0 ? (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-center space-y-2">
              <Layers className="w-8 h-8 text-zinc-600 mx-auto" />
              <p className="text-xs font-semibold text-zinc-300">No active tools yet</p>
              <p className="text-[11px] text-zinc-500">
                Purchased Websites, Audio, Video Calls, and Video Edits appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {usage.map((u) => {
                if (u.kind === 'website') {
                  const delivered = u.status === 'delivered';
                  const deliveryDateStr = new Date(u.deliveryAt).toLocaleString([], {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  });
                  const scriptText = getWebsiteScriptText(u.tier);
                  const isScriptRevealed = Boolean(revealedScripts[u.id]);

                  return (
                    <div
                      key={u.id}
                      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] text-blue-400 font-semibold">
                            Type: Website · {u.tier === 'expert' ? 'Expert' : 'Common'}
                          </p>
                          <p className="text-sm font-bold text-white truncate">{u.websiteName}</p>
                        </div>
                        <span
                          className={`text-[10.5px] font-semibold shrink-0 flex items-center gap-1 ${
                            delivered ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {delivered ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" /> Delivered
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5" /> Pending ({deliveryDateStr})
                            </>
                          )}
                        </span>
                      </div>

                      {delivered ? (
                        <>
                          <div className="flex items-center justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-xl px-2.5 py-2">
                            <span className="text-[11px] font-mono text-sky-400 truncate select-all">
                              {u.fullUrl}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                handleCopyValue(u.fullUrl, `link_${u.id}`);
                                setRevealedScripts((prev) => ({ ...prev, [u.id]: true }));
                              }}
                              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[10.5px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                            >
                              {copiedKey === `link_${u.id}` ? (
                                <>
                                  <Check className="w-3 h-3" /> Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" /> Copy Link
                                </>
                              )}
                            </button>
                          </div>

                          {isScriptRevealed && (
                            <div className="bg-zinc-950 border border-emerald-500/30 rounded-xl p-2.5 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-bold text-emerald-400">
                                  Generated Client Script ({u.tier === 'expert' ? 'Expert' : 'Common'})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyValue(scriptText, `script_${u.id}`)}
                                  className="px-2 py-0.5 rounded-md bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  {copiedKey === `script_${u.id}` ? (
                                    <>
                                      <Check className="w-3 h-3" /> Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" /> Copy
                                    </>
                                  )}
                                </button>
                              </div>
                              <p className="text-[11.5px] text-zinc-200 leading-snug">{scriptText}</p>
                            </div>
                          )}
                        </>
                      ) : (
                        <p className="text-[11px] text-zinc-400 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2">
                          Building {u.domainFull}. Your link & script will unlock here and arrive in Mail on {deliveryDateStr}.
                        </p>
                      )}
                    </div>
                  );
                }

                if (u.kind === 'audio') {
                  return (
                    <div
                      key={u.id}
                      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-semibold text-emerald-400">
                          Audio · {u.platform}
                        </p>
                        <p className="text-xs font-bold text-white">
                          {u.platform} Audio ({formatDurationClock(u.durationSec)})
                        </p>
                        <p className="text-[11px] text-zinc-400 tabular-nums">
                          Remaining uses: {u.remainingCount} / {u.totalCount}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveAudioUse(u);
                          setAudioCustomVoice('');
                          setAudioWhatToSay('');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shrink-0 cursor-pointer"
                      >
                        Use
                      </button>
                    </div>
                  );
                }

                if (u.kind === 'video_call') {
                  return (
                    <div
                      key={u.id}
                      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-semibold text-violet-400">
                          Video Call · WhatsApp
                        </p>
                        <p className="text-xs font-bold text-white truncate">
                          WhatsApp Video Call{u.customLabel ? ` (${u.customLabel})` : ''}
                        </p>
                        <p className="text-[11px] text-zinc-400 tabular-nums">
                          {formatVideoCallDuration(u.durationSec)} · {u.remainingCount} / {u.totalCount} left
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveVcUse(u);
                          setVcMeName('');
                          setVcReceiverName('');
                          setVcTopic('');
                          setVcDescription('');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shrink-0 cursor-pointer"
                      >
                        Use
                      </button>
                    </div>
                  );
                }

                return (
                  <div
                    key={u.id}
                    className="bg-zinc-900 border border-zinc-800 rounded-2xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <VaultThumb
                        vaultKey={u.pictureVaultKey}
                        className="w-11 h-11 rounded-xl object-cover shrink-0 border border-zinc-700"
                      />
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-semibold text-amber-400">Video Edit</p>
                        <p className="text-xs font-bold text-white truncate">
                          Video Edit{u.customLabel ? ` (${u.customLabel})` : ''}
                        </p>
                        <p className="text-[11px] text-zinc-400 tabular-nums">
                          {formatDurationClock(u.durationSec)} · {u.remainingCount} / {u.totalCount} left
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveVeUse(u);
                        setVeDescription('');
                        setVePlatform('WhatsApp');
                      }}
                      className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      Use
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================== CART CUSTOM NAME PROMPT (VIDEO CALL / VIDEO EDIT) ======================== */}
      {cartLabelPrompt && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-zinc-900 border border-zinc-700 rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-white">Name for Cart Item</h3>
            <p className="text-[11px] text-zinc-400">
              Enter a label (for example: &ldquo;for my friend&rdquo;) so you can identify it in your Cart.
            </p>
            <input
              type="text"
              value={cartLabelPrompt.labelInput}
              onChange={(e) =>
                setCartLabelPrompt({ ...cartLabelPrompt, labelInput: e.target.value })
              }
              placeholder="for my friend"
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500"
              autoFocus
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCartLabelPrompt(null)}
                className="py-2 rounded-xl bg-zinc-800 text-xs font-bold text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmAddToCartWithLabel()}
                className="py-2 rounded-xl bg-blue-600 text-xs font-bold text-white cursor-pointer"
              >
                Add to Cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================== USE MODAL: AUDIO ======================== */}
      {activeAudioUse && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-zinc-900 border border-zinc-700 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                Use {activeAudioUse.platform} Audio
              </h3>
              <button
                type="button"
                onClick={() => setActiveAudioUse(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-300 block">
                Custom Voice
              </label>
              <input
                type="text"
                value={audioCustomVoice}
                onChange={(e) => setAudioCustomVoice(e.target.value)}
                placeholder="e.g. Elon Musk"
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-300 block">
                What to say
              </label>
              <textarea
                rows={3}
                value={audioWhatToSay}
                onChange={(e) => setAudioWhatToSay(e.target.value)}
                placeholder="e.g. I asked you to do it, but you didn't"
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>

            <button
              type="button"
              onClick={handleSubmitAudioUse}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Open {activeAudioUse.platform} & Select Contacts</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ======================== USE MODAL: VIDEO CALL ======================== */}
      {activeVcUse && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-zinc-900 border border-zinc-700 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">WhatsApp Video Call</h3>
              <button
                type="button"
                onClick={() => setActiveVcUse(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label className="text-[10.5px] font-semibold text-zinc-300 block">Me</label>
                <input
                  type="text"
                  value={vcMeName}
                  onChange={(e) => setVcMeName(e.target.value)}
                  placeholder="Caller name"
                  className="w-full px-2.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10.5px] font-semibold text-zinc-300 block">Receiver</label>
                <input
                  type="text"
                  value={vcReceiverName}
                  onChange={(e) => setVcReceiverName(e.target.value)}
                  placeholder="Receiver name"
                  className="w-full px-2.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10.5px] font-semibold text-zinc-300 block">Topic</label>
              <input
                type="text"
                value={vcTopic}
                onChange={(e) => setVcTopic(e.target.value)}
                placeholder="e.g. business partnership"
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10.5px] font-semibold text-zinc-300 block">Description</label>
              <textarea
                rows={3}
                value={vcDescription}
                onChange={(e) => setVcDescription(e.target.value)}
                placeholder="What Me tells Receiver on the call..."
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10.5px] font-semibold text-zinc-300 block">Send Via</label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['WhatsApp', 'Messenger', 'Inbox'] as const).map((plat) => (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => setVcPlatform(plat)}
                    className={`py-1.5 rounded-lg text-[10.5px] font-bold border transition cursor-pointer ${
                      vcPlatform === plat
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                    }`}
                  >
                    {plat}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSubmitVideoCallUse}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Open {vcPlatform} & Select 1 Contact</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ======================== USE MODAL: VIDEO EDIT ======================== */}
      {activeVeUse && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-zinc-900 border border-zinc-700 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Use Video Edit</h3>
              <button
                type="button"
                onClick={() => setActiveVeUse(null)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-300 block">
                Description (What the video is about)
              </label>
              <textarea
                rows={3}
                value={veDescription}
                onChange={(e) => setVeDescription(e.target.value)}
                placeholder="Describe what happens in the video..."
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-zinc-300 block">
                Send To
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setVePlatform('WhatsApp')}
                  className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    vePlatform === 'WhatsApp'
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => setVePlatform('Inbox')}
                  className={`py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    vePlatform === 'Inbox'
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-400'
                  }`}
                >
                  Inbox
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSubmitVideoEditUse}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Open {vePlatform} & Select Contacts</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ======================== PERSISTENT MONIPAY CHECKOUT MODAL ======================== */}
      {checkoutSession && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-zinc-900 border border-zinc-700 rounded-3xl p-4 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">Complete Payment</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearToolsCheckoutSession();
                  setCheckoutSession(null);
                  setPayCheckFeedback(null);
                }}
                className="text-[11px] text-zinc-400 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-400">Amount Due</span>
                <span className="text-base font-extrabold text-emerald-400 tabular-nums">
                  {formatNairaTools(checkoutSession.totalNGN)}
                </span>
              </div>

              <div className="border-t border-zinc-800 pt-2 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] text-zinc-500">10-Digit Account Number</p>
                    <p className="text-sm font-mono font-bold text-white tracking-wider">
                      {checkoutSession.accountNumber}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyValue(checkoutSession.accountNumber, 'pay_acct')}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-sky-300 flex items-center gap-1 cursor-pointer"
                  >
                    {copiedKey === 'pay_acct' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedKey === 'pay_acct' ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div>
                  <p className="text-[10px] text-zinc-500">Account Name</p>
                  <p className="text-xs font-bold text-zinc-200">{checkoutSession.accountName}</p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-[10px] text-zinc-500">Bank Name</p>
                    <p className="text-xs font-bold text-emerald-300">{checkoutSession.bankName}</p>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-[10.5px] text-zinc-400 leading-relaxed">
              Transfer the exact amount via MoniPay. Typing the 10-digit account number in MoniPay automatically shows the account name and bank name. This modal stays open until paid.
            </p>

            {payCheckFeedback && (
              <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-[10.5px] text-amber-300 flex items-start gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{payCheckFeedback}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {setActiveApp && (
                <button
                  type="button"
                  onClick={() => setActiveApp('monipay')}
                  className="py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold cursor-pointer"
                >
                  Open MoniPay
                </button>
              )}
              <button
                type="button"
                disabled={isVerifyingPay}
                onClick={handleVerifyPaymentClick}
                className={`py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer ${
                  setActiveApp ? '' : 'col-span-2'
                }`}
              >
                {isVerifyingPay ? 'Checking...' : 'I Have Paid'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
